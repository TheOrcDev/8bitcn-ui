import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  InstallationCommandsBlock,
  PACKAGE_MANAGER_KEY,
  UI_LIBRARY_KEY,
} from "@/components/installation-commands-block";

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
    expect(shownCommand()).toBe("pnpm dlx shadcn@latest add @8bitcn/card");
  });

  it("ignores a stored value it doesn't know", () => {
    window.localStorage.setItem(UI_LIBRARY_KEY, "legacy");
    window.localStorage.setItem(PACKAGE_MANAGER_KEY, "pip");
    render(<InstallationCommandsBlock hasRadix packageName="dialog" />);

    expect(shownCommand()).toBe("pnpm dlx shadcn@latest add @8bitcn/dialog");
  });
});
