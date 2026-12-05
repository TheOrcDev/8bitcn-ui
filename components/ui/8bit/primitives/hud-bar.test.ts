import type { OptionsOf } from "@ui-sdk/core";
import { checkPattern, checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import { hudBar } from "@/components/ui/8bit/primitives/hud-bar";

const MARKUP =
  '<frame><root aria-label="Health"><indicator></indicator></root></frame>';

const mounted: { unmount: () => void }[] = [];
function mountBar(options: OptionsOf<typeof hudBar>) {
  const view = mount(hudBar, options, MARKUP);
  mounted.push(view);
  return view;
}

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("hud-bar", () => {
  test("reads value, max and percent from options", () => {
    const view = mountBar({ reading: 750, max: 1000 });
    expect(view.state).toMatchObject({
      value: 750,
      min: 0,
      max: 1000,
      percent: 75,
      low: false,
      empty: false,
      full: false,
    });
    const bar = view.part("root");
    expect(bar?.getAttribute("role")).toBe("progressbar");
    expect(bar?.getAttribute("aria-valuenow")).toBe("750");
    expect(bar?.getAttribute("aria-valuemax")).toBe("1000");
    expect(bar?.getAttribute("aria-valuetext")).toBe("75%");
  });

  test("damage to 30% turns the bar low, and heal refills it", async () => {
    const view = mountBar({ reading: 75 });
    view.api.damage(45);
    await view.settle();
    expect(view.state).toMatchObject({ value: 30, percent: 30, low: true });
    for (const slot of ["frame", "root", "indicator"] as const) {
      expect(view.part(slot)?.hasAttribute("data-low")).toBe(true);
    }

    view.api.heal();
    await view.settle();
    expect(view.state).toMatchObject({ value: 100, low: false, full: true });
    expect(view.part("frame")?.hasAttribute("data-full")).toBe(true);
    expect(view.changes.map((change) => change.reason)).toEqual([
      "damage",
      "heal",
    ]);
  });

  test("clamps to 0…max and empties at 0", async () => {
    const view = mountBar({ defaultValue: 20 });
    view.api.damage(500);
    await view.settle();
    expect(view.state).toMatchObject({ value: 0, empty: true, low: true });
    view.api.heal(250);
    await view.settle();
    expect(view.state.value).toBe(100);
    view.api.setValue(40);
    await view.settle();
    expect(view.state.value).toBe(40);
  });

  test("refuses amounts that aren't numbers of 0 or more", () => {
    const view = mountBar({ reading: 50 });
    expect(() => view.api.damage(-5)).toThrow("damage takes an amount");
    expect(() => view.api.heal(Number.NaN)).toThrow("heal takes an amount");
    expect(() =>
      view.api.setValue("lots" as unknown as number)
    ).toThrow("setValue takes");
    expect(view.state.value).toBe(50);
  });

  test("a controlled bar asks onValueChange and waits for the value", async () => {
    const asked: number[] = [];
    const view = mountBar({
      value: 80,
      onValueChange: (value) => asked.push(value),
    });
    view.api.damage(10);
    await view.settle();
    expect(asked).toEqual([70]);
    expect(view.state.value).toBe(80);
  });

  test("a canceled change leaves the value", async () => {
    const view = mountBar({
      defaultValue: 80,
      onValueChange: (_value, details) => details.cancel(),
    });
    expect(view.api.damage(10)).toBe(false);
    await view.settle();
    expect(view.state.value).toBe(80);
  });

  test("is a read-out, not an input: no slider pattern, no tab stop", async () => {
    const view = mountBar({ reading: 60 });
    // checkPattern has no progressbar pattern. Checking against slider proves
    // the id references are sound (no other problem is listed) and that the
    // bar takes no keyboard input.
    await expect(checkPattern(view.root, "slider")).rejects.toThrow(
      /found 1 problem[\s\S]*isn't a slider/
    );
    expect(view.root.querySelector("[tabindex]")).toBeNull();
  });

  test("renders the same attributes on the server", () => {
    const html = checkServer(hudBar, { reading: 30 }, MARKUP);
    expect(html).toContain('role="progressbar"');
    expect(html).toContain('aria-valuenow="30"');
    expect(html).toContain("data-low");
    expect(html).toContain("--hud-bar-value:30%");
  });
});
