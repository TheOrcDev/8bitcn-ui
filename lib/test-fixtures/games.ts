import type { Direction } from "@/lib/games/crate-pusher";

export const REGRESSION_LEVEL = [
  "#########",
  "# . . . #",
  "#       #",
  "# $ $ $ #",
  "#   @   #",
  "#########",
] as const;

export const SINGLE_CRATE_LEVEL = [
  "#####",
  "# . #",
  "# $ #",
  "# @ #",
  "#####",
] as const;

export const REGRESSION_SOLUTION = "UUDDLLUUDDRRRRUU";
export const WARM_CIRCUIT_SOLUTION = "URULULLDDRLURDRLURRD";

const DIRS: Record<string, Direction> = {
  D: "down",
  L: "left",
  R: "right",
  U: "up",
};
const KEYS: Record<string, string> = {
  D: "ArrowDown",
  L: "ArrowLeft",
  R: "ArrowRight",
  U: "ArrowUp",
};

function decode<T>(solution: string, table: Record<string, T>): readonly T[] {
  return [...solution].map((s) => {
    const val = table[s];
    if (!val) {
      throw new Error(`Unsupported solution direction "${s}".`);
    }
    return val;
  });
}

export const decodeDirections = (s: string) => decode(s, DIRS);
export const decodeKeys = (s: string) => decode(s, KEYS);
