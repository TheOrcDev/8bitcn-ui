import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CopyCommandButtonClient } from "@/components/copy-command-button-client";
import { InstallationCommandsBlock } from "@/components/installation-commands-block";
import { PACKAGE_MANAGER_KEY, UI_LIBRARY_KEY } from "@/lib/install-command";
import { installLocalStorage } from "@/lib/test-fixtures/dom";

vi.mock("@/components/ui/8bit/toast", () => ({ toast: vi.fn() }));

const writeText = vi.fn<(text: string) => Promise<void>>();
const TOP_COMMAND = "pnpm dlx shadcn@latest add @8bitcn/dialog";
const CARD_COMMAND = "pnpm dlx shadcn@latest add @8bitcn/card";
installLocalStorage();

const DEPRECATED = /Deprecated/;
const REMOVED = /removed in the release after next/;

const shownCommand = () => screen.getByRole("tabpanel").textContent;
const btn = (name: string) => screen.getByRole("button", { name });
const tab = (name: string) => screen.getByRole("tab", { name });
const stubClipboard = () =>
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });

beforeEach(() => {
  window.localStorage.clear();
  writeText.mockReset().mockResolvedValue(undefined);
  stubClipboard();
});

afterEach(cleanup);

describe("InstallationCommandsBlock", () => {
  it("defaults to UI SDK and pnpm", () => {
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);
    expect(btn("UI SDK").getAttribute("aria-pressed")).toBe("true");
    expect(shownCommand()).toBe(TOP_COMMAND);
  });

  it("shows and copies the Radix UI command after the switch", async () => {
    const user = userEvent.setup();
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    await user.click(btn("Radix UI"));
    expect(shownCommand()).toBe(
      "pnpm dlx shadcn@latest add @8bitcn/radix/dialog"
    );

    await user.click(tab("npm"));
    expect(shownCommand()).toBe("npx shadcn@latest add @8bitcn/radix/dialog");

    stubClipboard();
    await user.click(btn("Copy install command"));
    expect(writeText).toHaveBeenCalledWith(
      "npx shadcn@latest add @8bitcn/radix/dialog"
    );
  });

  it("marks the Radix UI version deprecated, with a link to migrate", async () => {
    const user = userEvent.setup();
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    expect(screen.queryByText(DEPRECATED)).toBeNull();

    await user.click(btn("Radix UI"));

    const note = screen.getByText(REMOVED, { selector: "p" });
    expect(note.textContent).toBe(
      "Deprecated: removed in the release after next. Migrate"
    );
    expect(
      screen.getByRole("link", { name: "Migrate" }).getAttribute("href")
    ).toBe("/docs/migration-ui-sdk");

    await user.click(btn("UI SDK"));
    expect(screen.queryByText(DEPRECATED)).toBeNull();
  });

  it("announces the deprecation when Radix UI is picked, not on load", async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(UI_LIBRARY_KEY, "radix");
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    const status = screen.getByRole("status");
    expect(screen.getByText(REMOVED, { selector: "p" })).toBeTruthy();
    expect(status.textContent).toBe("");

    await user.click(btn("UI SDK"));
    expect(status.textContent).toBe("");

    await user.click(btn("Radix UI"));
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe(
      "Radix UI version is deprecated: removed in the release after next."
    );

    await user.click(btn("UI SDK"));
    expect(status.textContent).toBe("");
  });

  it("remembers the choice on the next page", async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <InstallationCommandsBlock hasRadix packageName="dialog" />
    );
    await user.click(btn("Radix UI"));
    await user.click(tab("bun"));
    unmount();

    expect(window.localStorage.getItem(UI_LIBRARY_KEY)).toBe("radix");
    expect(window.localStorage.getItem(PACKAGE_MANAGER_KEY)).toBe("bun");

    render(<InstallationCommandsBlock hasRadix packageName="button" />);
    expect(btn("Radix UI").getAttribute("aria-pressed")).toBe("true");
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
    expect(screen.getAllByRole("tabpanel").map((p) => p.textContent)).toEqual([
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
    expect(shownCommand()).toBe(CARD_COMMAND);
  });

  it("ignores a stored value it doesn't know", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "legacy");
    window.localStorage.setItem(PACKAGE_MANAGER_KEY, "pip");
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);
    expect(shownCommand()).toBe(TOP_COMMAND);
  });
});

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

    await user.click(btn("Radix UI"));
    const radix = "pnpm dlx shadcn@latest add @8bitcn/radix/dialog";
    const top = document.querySelector("button[data-ui-library]");
    if (!(top instanceof HTMLButtonElement)) {
      throw new Error("The top command button is missing");
    }
    expect(top.getAttribute("data-ui-library")).toBe("radix");
    expect(top.textContent).toContain(radix);

    stubClipboard();
    await user.click(top);
    expect(writeText).toHaveBeenCalledWith(radix);
  });

  it("follows the package manager pick, on every item", async () => {
    const user = userEvent.setup();
    render(
      <>
        <CopyCommandButtonClient
          command={CARD_COMMAND}
          copyCommand={CARD_COMMAND}
          hasRadix={false}
        />
        <InstallationCommandsBlock hasRadix={false} packageName="card" />
      </>
    );

    await user.click(tab("yarn"));
    expect(
      document.querySelector("button[data-ui-library]")?.textContent
    ).toContain("yarn dlx shadcn@latest add @8bitcn/card");
  });

  it("keeps the UI SDK command on items without a Radix UI version", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "radix");
    render(
      <CopyCommandButtonClient
        command={CARD_COMMAND}
        copyCommand={CARD_COMMAND}
        hasRadix={false}
      />
    );
    expect(screen.getByText(CARD_COMMAND)).toBeTruthy();
  });
});
