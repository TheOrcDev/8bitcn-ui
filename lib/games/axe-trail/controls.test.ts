import { describe, expect, it } from "vitest";

import { applyAction, KEY_ACTIONS } from "@/lib/games/axe-trail/controls";
import {
  applyPad,
  EMPTY_PAD,
  justPressed,
} from "@/lib/games/axe-trail/gamepad";
import { createInput } from "@/lib/games/axe-trail/world";

describe("Axe Trail controls", () => {
  it("claims every key that would otherwise scroll the page", () => {
    for (const code of [
      "ArrowDown",
      "ArrowUp",
      "ArrowLeft",
      "ArrowRight",
      "Space",
    ]) {
      expect(KEY_ACTIONS[code], code).toBeDefined();
    }
  });

  it("counts a fresh press once and ignores key repeat", () => {
    const input = createInput();
    applyAction(input, "jump", true, false);
    expect(input).toMatchObject({ jumpHeld: true, jumpPressed: false });
    applyAction(input, "jump", true, true);
    expect(input.jumpPressed).toBe(true);
    applyAction(input, "dash", true, true);
    expect(input.dashPressed).toBe(true);
    applyAction(input, "down", true, true);
    expect(input).toMatchObject({ left: false, right: false });
  });

  it("writes only pad changes, so a resting pad never cancels a held key", () => {
    const input = createInput();
    input.right = true;
    applyPad(input, EMPTY_PAD, EMPTY_PAD);
    expect(input.right).toBe(true);
    const jumping = { ...EMPTY_PAD, jump: true };
    applyPad(input, jumping, EMPTY_PAD);
    expect(input).toMatchObject({ jumpHeld: true, jumpPressed: true });
    expect(justPressed(jumping, EMPTY_PAD, "jump")).toBe(true);
    expect(justPressed(jumping, jumping, "jump")).toBe(false);
  });
});
