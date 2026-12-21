// Axe Trail controls: one table for the keyboard handler, the gamepad poll
// and the how-to-play list on the page.

export type Action = "left" | "right" | "jump" | "attack" | "pause";

export const KEY_ACTIONS: Readonly<Record<string, Action>> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "jump",
  ArrowUp: "jump",
  KeyW: "jump",
  KeyZ: "jump",
  KeyX: "attack",
  KeyJ: "attack",
  Escape: "pause",
  KeyP: "pause",
};

export interface ControlRow {
  action: string;
  keys: readonly string[];
  touch: string;
}

export const CONTROL_ROWS: readonly ControlRow[] = [
  { action: "Move", keys: ["Arrows", "A", "D"], touch: "Left and right pads" },
  { action: "Jump", keys: ["Space", "Up", "W", "Z"], touch: "JUMP" },
  { action: "Axe", keys: ["X", "J"], touch: "AXE" },
  { action: "Pause", keys: ["Esc", "P"], touch: "Pause" },
];

interface HeldInput {
  attackPressed: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  left: boolean;
  right: boolean;
}

/**
 * Writes one control change into the game input. `fresh` is false for a
 * key's auto-repeat, which must not count as a new press.
 */
export function applyAction(
  input: HeldInput,
  action: Exclude<Action, "pause">,
  down: boolean,
  fresh: boolean
): void {
  const press = down && fresh;
  switch (action) {
    case "left":
      input.left = down;
      break;
    case "right":
      input.right = down;
      break;
    case "jump":
      input.jumpHeld = down;
      input.jumpPressed ||= press;
      break;
    case "attack":
      input.attackPressed ||= press;
      break;
    default:
      break;
  }
}
