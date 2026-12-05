import type { OptionsOf } from "@ui-sdk/core";
import { checkPattern, checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import { enemyHealthDisplay } from "@/components/ui/8bit/primitives/enemy-health-display";

const MARKUP = [
  "<root>",
  "<label>Fire Dragon</label><level>Lv.25</level><health>850/1000</health>",
  "<bar><indicator></indicator></bar>",
  "</root>",
].join("");

const DRAGON = { name: "Fire Dragon", level: 25, reading: 850, max: 1000 };

const mounted: { unmount: () => void }[] = [];
function mountEnemy(options: OptionsOf<typeof enemyHealthDisplay>) {
  const view = mount(enemyHealthDisplay, options, MARKUP);
  mounted.push(view);
  return view;
}

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("enemy-health-display", () => {
  test("reads name, level and HP", () => {
    const view = mountEnemy(DRAGON);
    expect(view.state).toMatchObject({
      name: "Fire Dragon",
      level: 25,
      value: 850,
      max: 1000,
      percent: 85,
      low: false,
      defeated: false,
    });
  });

  test("names the group and the bar by the enemy's name", () => {
    const view = mountEnemy(DRAGON);
    const nameId = view.part("label")?.id;
    expect(nameId).toBeTruthy();
    expect(view.root.getAttribute("role")).toBe("group");
    expect(view.root.getAttribute("aria-labelledby")).toBe(nameId);
    const bar = view.part("bar");
    expect(bar?.getAttribute("role")).toBe("progressbar");
    expect(bar?.getAttribute("aria-labelledby")).toBe(nameId);
    expect(bar?.getAttribute("aria-valuetext")).toBe("850 of 1000 HP");
    expect(view.part("health")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("takes damage, goes low, then is defeated at 0", async () => {
    const view = mountEnemy(DRAGON);
    view.api.damage(600);
    await view.settle();
    expect(view.state).toMatchObject({ value: 250, low: true, defeated: false });

    view.api.damage(9999);
    await view.settle();
    expect(view.state).toMatchObject({ value: 0, percent: 0, defeated: true });
    expect(view.root.hasAttribute("data-defeated")).toBe(true);
    expect(view.part("bar")?.getAttribute("aria-valuenow")).toBe("0");
  });

  test("heal brings a defeated enemy back to full", async () => {
    const view = mountEnemy({ ...DRAGON, reading: 0 });
    expect(view.state.defeated).toBe(true);
    view.api.heal();
    await view.settle();
    expect(view.state).toMatchObject({ value: 1000, defeated: false });
    expect(view.root.hasAttribute("data-defeated")).toBe(false);
  });

  test("reports changes with their reason", async () => {
    const view = mountEnemy(DRAGON);
    view.api.damage(50);
    view.api.setValue(500);
    await view.settle();
    expect(
      view.changes.map(({ key, value, reason }) => ({ key, value, reason }))
    ).toEqual([
      { key: "value", value: 800, reason: "damage" },
      { key: "value", value: 500, reason: "set-value" },
    ]);
  });

  test("has sound references and takes no keyboard input", async () => {
    const view = mountEnemy(DRAGON);
    // No APG pattern covers a labelled group with a progressbar; the slider
    // check lists only that it isn't one, so every id reference resolves.
    await expect(checkPattern(view.root, "slider")).rejects.toThrow(
      /found 1 problem[\s\S]*isn't a slider/
    );
    expect(view.root.querySelector("[tabindex]")).toBeNull();
  });

  test("renders the same attributes on the server", () => {
    const html = checkServer(
      enemyHealthDisplay,
      { ...DRAGON, reading: 0 },
      MARKUP
    );
    expect(html).toContain('role="group"');
    expect(html).toContain('role="progressbar"');
    expect(html).toContain("data-defeated");
  });
});
