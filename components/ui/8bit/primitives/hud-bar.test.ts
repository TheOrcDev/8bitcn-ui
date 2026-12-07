import { checkPattern, checkServer } from "@ui-sdk/core/testing";
import { describe, expect, test } from "vitest";

import { hudBar } from "@/components/ui/8bit/primitives/hud-bar";
import { createPrimitiveHarness } from "@/lib/test-fixtures/primitives";

const MARKUP =
  '<frame><root aria-label="Health"><indicator></indicator></root></frame>';
const mountBar = createPrimitiveHarness(hudBar, MARKUP);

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
    for (const [attr, expected] of [
      ["role", "progressbar"],
      ["aria-valuenow", "750"],
      ["aria-valuemax", "1000"],
      ["aria-valuetext", "75%"],
    ] as const) {
      expect(bar?.getAttribute(attr)).toBe(expected);
    }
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
    expect(view.changes.map((c) => c.reason)).toEqual(["damage", "heal"]);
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
    expect(() => view.api.setValue("lots" as unknown as number)).toThrow(
      "setValue takes"
    );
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
    for (const snippet of [
      'role="progressbar"',
      'aria-valuenow="30"',
      "data-low",
      "--hud-bar-value:30%",
    ]) {
      expect(html).toContain(snippet);
    }
  });
});
