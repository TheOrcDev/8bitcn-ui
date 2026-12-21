import { describe, expect, it } from "vitest";

import {
  joinSegments,
  LEVELS,
  type ParsedLevel,
  parseLevel,
} from "@/lib/games/axe-trail/levels";

// A coarse reachability check in tiles: from every spot the orc can stand,
// a jump reaches spots up to 3 tiles higher and a few tiles across (more
// when falling). It ignores ceilings, so it can pass a level a player finds
// hard, but it fails a level with a gap or a ledge nobody can make.

const SOLID = new Set(["#", "C", "H", "x", "m"]);
const STAND_ON = new Set(["#", "C", "H", "=", "_", "x", "m"]);
const HAZARD = new Set(["^", "~", "L"]);
const DASH_REACH = 5;
const MAX_RISE = 3;
const WIDE = /wide/;
const UNKNOWN = /unknown/;
const NEEDS_START = /"P"/;

function jumpAcross(rise: number): number {
  if (rise >= 3) {
    return 2;
  }
  if (rise >= 0) {
    return 4;
  }
  return Math.min(7, 4 - rise);
}

/** Tiles across one jump covers; the chop-dash adds a few from Bog Hollow. */
const reachAcross = (level: ParsedLevel, rise: number) =>
  jumpAcross(rise) + (level.def.biome === "forest" ? 0 : DASH_REACH);

/** Cracked walls are open to the chop-dash. */
const canPass = (level: ParsedLevel, ch: string) =>
  !SOLID.has(ch) || (ch === "x" && level.def.biome !== "forest");

function standable(level: ParsedLevel, x: number, y: number): boolean {
  const here = level.tiles[y]?.[x];
  const below = level.tiles[y + 1]?.[x];
  return (
    here !== undefined &&
    canPass(level, here) &&
    !HAZARD.has(here) &&
    below !== undefined &&
    STAND_ON.has(below)
  );
}

function reachableSpots(level: ParsedLevel): Set<string> {
  const spots: { x: number; y: number }[] = [];
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (standable(level, x, y)) {
        spots.push({ x, y });
      }
    }
  }
  const key = (s: { x: number; y: number }) => `${s.x},${s.y}`;
  const start = { x: level.start.tx, y: level.start.ty };
  const seen = new Set<string>([key(start)]);
  const queue = [start];
  while (queue.length > 0) {
    const from = queue.shift();
    if (!from) {
      break;
    }
    for (const to of spots) {
      const rise = from.y - to.y;
      const across = Math.abs(to.x - from.x);
      if (
        rise <= MAX_RISE &&
        across <= reachAcross(level, rise) &&
        !seen.has(key(to))
      ) {
        seen.add(key(to));
        queue.push(to);
      }
    }
  }
  return seen;
}

describe("Axe Trail levels", () => {
  it("joins segments row by row", () => {
    expect(joinSegments(["ab", "cd"], ["e", "f"])).toEqual(["abe", "cdf"]);
  });

  it("rejects ragged rows, unknown tiles and a missing start", () => {
    const def = { biome: "forest" as const, id: "x", name: "X" };
    expect(() => parseLevel({ ...def, rows: ["P.G", "##"] })).toThrow(WIDE);
    expect(() => parseLevel({ ...def, rows: ["P?G", "###"] })).toThrow(UNKNOWN);
    expect(() => parseLevel({ ...def, rows: ["..G", "###"] })).toThrow(
      NEEDS_START
    );
  });

  it("has unique ids", () => {
    const ids = LEVELS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const def of LEVELS) {
    describe(def.id, () => {
      const level = parseLevel(def);
      const reach = reachableSpots(level);

      it("starts on solid ground", () => {
        expect(standable(level, level.start.tx, level.start.ty)).toBe(true);
      });

      it("hides three runestones and at least one checkpoint", () => {
        expect(level.pickups.filter((p) => p.ch === "R")).toHaveLength(3);
        expect(level.checkpoints.length).toBeGreaterThan(0);
      });

      it("can reach the totem from the start", () => {
        expect(reach.has(`${level.goal.tx},${level.goal.ty}`)).toBe(true);
      });

      it("can reach every runestone", () => {
        for (const rune of level.pickups.filter((p) => p.ch === "R")) {
          const near = [...reach].some((spot) => {
            const [x, y] = spot.split(",").map(Number);
            const rise = y - rune.ty;
            return rise >= 0 && rise <= MAX_RISE && Math.abs(x - rune.tx) <= 4;
          });
          expect(near, `rune at ${rune.tx},${rune.ty}`).toBe(true);
        }
      });
    });
  }
});
