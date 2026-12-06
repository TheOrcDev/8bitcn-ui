import type { OptionsOf } from "@ui-sdk/core";
import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import { difficultySelect } from "@/components/ui/8bit/primitives/difficulty-select";
import {
  findChoice,
  gameMenu,
} from "@/components/ui/8bit/primitives/game-menu";

const MARKUP = "<root></root>";

const ITEMS = [
  { value: "start-game", label: "START GAME" },
  { value: "options", label: "OPTIONS" },
  { value: "quit", label: "QUIT" },
];

const mounted: { unmount: () => void }[] = [];
function mountMenu(options: OptionsOf<typeof gameMenu>) {
  const view = mount(gameMenu, options, MARKUP);
  mounted.push(view);
  return view;
}

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("game-menu", () => {
  test("starts with nothing chosen and lists its entries", () => {
    const view = mountMenu({ items: ITEMS });
    expect(view.state).toMatchObject({ value: null, items: ITEMS });
    expect(view.root.getAttribute("role")).toBe("group");
    expect(view.root.hasAttribute("data-value")).toBe(false);
  });

  test("chooses an entry by value or label", async () => {
    const view = mountMenu({ items: ITEMS });
    view.api.setValue("options");
    await view.settle();
    expect(view.state.value).toBe("options");
    expect(view.root.getAttribute("data-value")).toBe("options");

    view.api.setValue("start game");
    await view.settle();
    expect(view.state.value).toBe("start-game");
  });

  test("refuses an entry it doesn't have", () => {
    const view = mountMenu({ items: ITEMS, defaultValue: "quit" });
    expect(() => view.api.setValue("Load Game")).toThrow(
      'No item "Load Game". Its items: START GAME, OPTIONS, QUIT.'
    );
    expect(view.state.value).toBe("quit");
  });

  test("reports presses and set-values with their reason", async () => {
    const changes: { value: string | null; reason: string }[] = [];
    const view = mountMenu({
      items: ITEMS,
      onValueChange: (value, details) => {
        changes.push({ value, reason: details.reason });
      },
    });
    expect(view.api.pressItem("quit")).toBe(true);
    await view.settle();
    // Pressing the entry chosen last changes nothing; the React parts still
    // report it to onSelect.
    expect(view.api.pressItem("quit")).toBe(false);
    view.api.setValue("OPTIONS");
    await view.settle();
    expect(changes).toEqual([
      { value: "quit", reason: "item-press" },
      { value: "options", reason: "set-value" },
    ]);
  });

  test("asks for a controlled value instead of writing it", async () => {
    const asked: (string | null)[] = [];
    const view = mountMenu({
      items: ITEMS,
      value: "options",
      onValueChange: (value) => {
        asked.push(value);
      },
    });
    view.api.setValue("quit");
    await view.settle();
    expect(asked).toEqual(["quit"]);
    expect(view.state.value).toBe("options");
  });

  test("renders the same attributes on the server", () => {
    const html = checkServer(
      gameMenu,
      { items: ITEMS, defaultValue: "options" },
      MARKUP
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('data-value="options"');
  });
});

describe("difficulty-select", () => {
  test("is its own kind with the same choice api", async () => {
    const view = mount(
      difficultySelect,
      {
        items: [
          { value: "easy", label: "EASY" },
          { value: "hard", label: "HARD" },
        ],
        defaultValue: "easy",
      },
      MARKUP
    );
    mounted.push(view);
    expect(view.root.getAttribute("data-slot")).toBe("difficulty-select");
    view.api.setValue("Hard");
    await view.settle();
    expect(view.state.value).toBe("hard");
  });
});

describe("findChoice", () => {
  test("matches a value exactly, then a label or value in any case", () => {
    expect(findChoice(ITEMS, "quit")?.value).toBe("quit");
    expect(findChoice(ITEMS, "Start Game")?.value).toBe("start-game");
    expect(findChoice(ITEMS, "OPTIONS ")?.value).toBe("options");
    expect(findChoice(ITEMS, 3)).toBeUndefined();
  });
});
