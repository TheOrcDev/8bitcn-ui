import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CopyCommandButtonClient } from "@/components/copy-command-button-client";
import { InstallationCommandsBlock } from "@/components/installation-commands-block";
import { PACKAGE_MANAGER_KEY, UI_LIBRARY_KEY } from "@/lib/install-command";

vi.mock("@/components/ui/8bit/toast", () => ({ toast: vi.fn() }));

const writeText = vi.fn<(text: string) => Promise<void>>();

// jsdom's opaque origin has no localStorage: give the test a real Storage.
class MemoryStorage implements Storage {
  readonly #items = new Map<string, string>();
  get length() {
    return this.#items.size;
  }
  clear() {
    this.#items.clear();
  }
  getItem(key: string) {
    return this.#items.get(key) ?? null;
  }
  key(index: number) {
    return [...this.#items.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.#items.delete(key);
  }
  setItem(key: string, value: string) {
    this.#items.set(key, String(value));
  }
}

Object.defineProperty(window, "localStorage", {
  configurable: true,
  value: new MemoryStorage(),
});

const DEPRECATED = /Deprecated/;
const REMOVED = /removed in the release after next/;

function shownCommand() {
  return screen.getByRole("tabpanel").textContent;
}

beforeEach(() => {
  window.localStorage.clear();
  writeText.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(cleanup);

describe("InstallationCommandsBlock", () => {
  it("defaults to UI SDK and pnpm", () => {
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    expect(
      screen
        .getByRole("button", { name: "UI SDK" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(shownCommand()).toBe("pnpm dlx shadcn@latest add @8bitcn/dialog");
  });

  it("shows and copies the Radix UI command after the switch", async () => {
    const user = userEvent.setup();
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    await user.click(screen.getByRole("button", { name: "Radix UI" }));

    expect(shownCommand()).toBe(
      "pnpm dlx shadcn@latest add @8bitcn/radix/dialog"
    );

    await user.click(screen.getByRole("tab", { name: "npm" }));
    expect(shownCommand()).toBe("npx shadcn@latest add @8bitcn/radix/dialog");

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await user.click(
      screen.getByRole("button", { name: "Copy install command" })
    );
    expect(writeText).toHaveBeenCalledWith(
      "npx shadcn@latest add @8bitcn/radix/dialog"
    );
  });

  it("marks the Radix UI version deprecated, with a link to migrate", async () => {
    const user = userEvent.setup();
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    expect(screen.queryByText(DEPRECATED)).toBeNull();

    await user.click(screen.getByRole("button", { name: "Radix UI" }));

    const note = screen.getByText(REMOVED, { selector: "p" });
    expect(note.textContent).toBe(
      "Deprecated: removed in the release after next. Migrate"
    );
    expect(
      screen.getByRole("link", { name: "Migrate" }).getAttribute("href")
    ).toBe("/docs/migration-ui-sdk");

    await user.click(screen.getByRole("button", { name: "UI SDK" }));
    expect(screen.queryByText(DEPRECATED)).toBeNull();
  });

  it("announces the deprecation when Radix UI is picked, not on load", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(UI_LIBRARY_KEY, "radix");
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    const status = screen.getByRole("status");
    expect(screen.getByText(REMOVED, { selector: "p" })).toBeTruthy();
    expect(status.textContent).toBe("");

    await user.click(screen.getByRole("button", { name: "UI SDK" }));
    expect(status.textContent).toBe("");

    await user.click(screen.getByRole("button", { name: "Radix UI" }));
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe(
      "Radix UI version is deprecated: removed in the release after next."
    );

    await user.click(screen.getByRole("button", { name: "UI SDK" }));
    expect(status.textContent).toBe("");
  });

  it("remembers the choice on the next page", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <InstallationCommandsBlock hasRadix packageName="dialog" />
    );
    await user.click(screen.getByRole("button", { name: "Radix UI" }));
    await user.click(screen.getByRole("tab", { name: "bun" }));
    unmount();

    expect(window.localStorage.getItem(UI_LIBRARY_KEY)).toBe("radix");
    expect(window.localStorage.getItem(PACKAGE_MANAGER_KEY)).toBe("bun");

    render(<InstallationCommandsBlock hasRadix packageName="button" />);
    expect(
      screen
        .getByRole("button", { name: "Radix UI" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(shownCommand()).toBe(
      "bunx --bun shadcn@latest add @8bitcn/radix/button"
    );
  });

  it("keeps every block on the page in sync", async () => {
    const user = userEvent.setup();
    render(
      <>
        <InstallationCommandsBlock hasRadix packageName="dialog" />
        <InstallationCommandsBlock hasRadix packageName="button" />
      </>
    );

    await user.click(screen.getAllByRole("button", { name: "Radix UI" })[0]);

    const panels = screen.getAllByRole("tabpanel").map((p) => p.textContent);
    expect(panels).toEqual([
      "pnpm dlx shadcn@latest add @8bitcn/radix/dialog",
      "pnpm dlx shadcn@latest add @8bitcn/radix/button",
    ]);
  });

  it("hides the switch on items without a Radix UI version", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "radix");
    render(<InstallationCommandsBlock hasRadix={false} packageName="card" />);

    expect(screen.queryByRole("button", { name: "Radix UI" })).toBeNull();
    expect(screen.queryByText(DEPRECATED)).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(shownCommand()).toBe("pnpm dlx shadcn@latest add @8bitcn/card");
  });

  it("ignores a stored value it doesn't know", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "legacy");
    window.localStorage.setItem(PACKAGE_MANAGER_KEY, "pip");
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    expect(shownCommand()).toBe("pnpm dlx shadcn@latest add @8bitcn/dialog");
  });
});

const TOP_COMMAND = "pnpm dlx shadcn@latest add @8bitcn/dialog";

describe("CopyCommandButtonClient", () => {
  it("shows the UI SDK command by default", () => {
    render(
      <CopyCommandButtonClient
        command={TOP_COMMAND}
        copyCommand={TOP_COMMAND}
        hasRadix
      />
    );

    expect(screen.getByText(TOP_COMMAND)).toBeTruthy();
  });

  it("follows the Radix UI pick from the install block", async () => {
    const user = userEvent.setup();
    render(
      <>
        <CopyCommandButtonClient
          command={TOP_COMMAND}
          copyCommand={TOP_COMMAND}
          hasRadix
        />
        <InstallationCommandsBlock hasRadix packageName="dialog" />
      </>
    );

    await user.click(screen.getByRole("button", { name: "Radix UI" }));
    const radix = "pnpm dlx shadcn@latest add @8bitcn/radix/dialog";
    const top = document.querySelector("button[data-ui-library]");
    if (!(top instanceof HTMLButtonElement)) {
      throw new Error("The top command button is missing");
    }
    expect(top.getAttribute("data-ui-library")).toBe("radix");
    expect(top.textContent).toContain(radix);

    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await user.click(top);
    expect(writeText).toHaveBeenCalledWith(radix);
  });

  it("follows the package manager pick, on every item", async () => {
    const user = userEvent.setup();
    const card = "pnpm dlx shadcn@latest add @8bitcn/card";
    render(
      <>
        <CopyCommandButtonClient
          command={card}
          copyCommand={card}
          hasRadix={false}
        />
        <InstallationCommandsBlock hasRadix={false} packageName="card" />
      </>
    );

    await user.click(screen.getByRole("tab", { name: "yarn" }));

    const top = document.querySelector("button[data-ui-library]");
    expect(top?.textContent).toContain(
      "yarn dlx shadcn@latest add @8bitcn/card"
    );
  });

  it("keeps the UI SDK command on items without a Radix UI version", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "radix");
    const card = "pnpm dlx shadcn@latest add @8bitcn/card";
    render(
      <CopyCommandButtonClient
        command={card}
        copyCommand={card}
        hasRadix={false}
      />
    );

    expect(screen.getByText(card)).toBeTruthy();
  });
});
