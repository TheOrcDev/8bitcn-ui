// Axe Trail gamepad support: reads the first standard-mapping pad each frame
// and turns button changes into the same actions the keyboard sends.

import { type Action, applyAction } from "@/lib/games/axe-trail/controls";
import type { GameInput } from "@/lib/games/axe-trail/world";

export type PadButton = Action | "up" | "down" | "confirm";

export type PadSnapshot = Readonly<Record<PadButton, boolean>>;

const STICK_DEADZONE = 0.45;

/** Standard mapping button indexes for each action. */
const BUTTONS: Readonly<Record<PadButton, readonly number[]>> = {
  attack: [1, 2],
  confirm: [0],
  dash: [5, 7],
  down: [13],
  jump: [0],
  left: [14],
  pause: [9],
  right: [15],
  up: [12],
};

export const EMPTY_PAD: PadSnapshot = {
  attack: false,
  confirm: false,
  dash: false,
  down: false,
  jump: false,
  left: false,
  pause: false,
  right: false,
  up: false,
};

function firstPad(): Gamepad | null {
  if (typeof navigator === "undefined" || !navigator.getGamepads) {
    return null;
  }
  for (const pad of navigator.getGamepads()) {
    if (pad?.connected) {
      return pad;
    }
  }
  return null;
}

const pressed = (pad: Gamepad, indexes: readonly number[]) =>
  indexes.some((i) => pad.buttons[i]?.pressed === true);

/** The buttons held on the first connected pad, or null with no pad. */
export function readPad(): PadSnapshot | null {
  const pad = firstPad();
  if (!pad) {
    return null;
  }
  const x = pad.axes[0] ?? 0;
  const y = pad.axes[1] ?? 0;
  const held = (button: PadButton) => pressed(pad, BUTTONS[button]);
  return {
    attack: held("attack"),
    confirm: held("confirm"),
    dash: held("dash"),
    down: held("down") || y > STICK_DEADZONE,
    jump: held("jump"),
    left: held("left") || x < -STICK_DEADZONE,
    pause: held("pause"),
    right: held("right") || x > STICK_DEADZONE,
    up: held("up") || y < -STICK_DEADZONE,
  };
}

const PLAY_ACTIONS = ["left", "right", "jump", "attack", "dash"] as const;

/**
 * Writes the pad's changes since the last frame into the game input. Only
 * changes are written, so a resting pad never cancels a held key.
 */
export function applyPad(
  input: GameInput,
  now: PadSnapshot,
  before: PadSnapshot
): void {
  for (const action of PLAY_ACTIONS) {
    if (now[action] !== before[action]) {
      applyAction(input, action, now[action], true);
    }
  }
}

/** True on the frame a button goes down. */
export const justPressed = (
  now: PadSnapshot,
  before: PadSnapshot,
  button: PadButton
) => now[button] && !before[button];
