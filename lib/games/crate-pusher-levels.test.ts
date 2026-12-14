// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  createCratePusherState,
  isCratePusherSolved,
  moveCratePusher,
  parseCratePusherLevel,
  startCratePusher,
} from "@/lib/games/crate-pusher";
import {
  CRATE_PUSHER_LEVELS,
  createCratePusherShuffleBag,
  drawCratePusherShuffleBag,
} from "@/lib/games/crate-pusher-levels";
import {
  decodeDirections,
  WARM_CIRCUIT_SOLUTION,
} from "@/lib/test-fixtures/games";

// Each entry: "id:expectedMoves:expectedPushes:moves"
const VERIFIED_SOLUTIONS = [
  `warm-circuit:20:8:${WARM_CIRCUIT_SOLUTION}`,
  "side-step:28:6:ULLDDLDRRRUULULLLDDUURRDDLDR",
  "relay-room:38:7:UUURRRRDDDLLULLDRURUDRDDLULUUURDLDDRUU",
  "corner-signal:48:8:RDDDLLLLUULUURDLDDDRRRURRUULDDRDLLLDLLUURDULUURD",
  "split-shift:46:10:UUURRRDRDDDLLUURUULLDLDDRDRDLUULUUURRRDDLDDRDL",
  "long-detour:89:9:LUUUUURRRDRULLLDDDLDDRULUUUURRRRRDULLLLDDLDDRULUUURRRDRRDUULLLLDLDDRULUURRRDRRDDUULLDRURD",
  "cross-current:47:10:DDDDRRRULUULLURDRDDRUDDRRUUUUULLLDDURRDLLDULULD",
  "crate-relay:62:11:LLDDRULLLLDRURRDRRRUULDLLURDLLDURRRDLLLDRRRLLLLDRUURRRRDLLLLDR",
  "switchback:68:12:RUULLDLDDDRLURDDRRUUULULLDDDRRURUULUDRDDLDDRULUURUUULDRDDLDDRULUULUR",
  "deep-storage:122:16:DDRRRUULRDDLLULUUDDDRRRUULLULUDRDDLURRRUUUULLDLRURRDDDDLLLUDRRRUUUULLDLLRRURRDDDDLLULULUULDDRRDDRRRUUUULLDLDLLDUUURDRDLULD",
  "backtrack-bay:49:11:ULRDDLLLDURRRUULDUULDRDRDDDLLLURRRUULDUULDRDDULLL",
  "narrow-orbit:50:12:LRDLURUDDLLRUUUURRDLDDDLLLRRUULDUUURDLDDRDLURRULLL",
  "forklift-loop:82:13:LLDDDUUURRDLULLDDDRDURRUDLLULUURDLDDDDRUULUUURRRRDLULLDDLDDDRRLULUURDLDDRRRLLLUURD",
  "wall-circuit:73:13:LLDDRUDRRRUDLLLUUDDRRURULDDLLUUUDDDRRUURUDLLRDDLLULUURURRRDDLLLUULURDRRRR",
  "long-haul:95:13:ULUULUURDLDLLDLLUURLDDDDRRRDRRRULUULUURDLLLDLLUURRDRRDDRDLUUULLURDRDDDLRUUULURDDDDLLULLDDRUURUL",
  "fourfold-gate:66:14:RURRURUDLDLLDRULUDRRURRDDLULLDRULLUUDDRRRUDRDDLULUUULLLURDRRRLLLUR",
  "packed-route:49:11:DLLULLDLDRUURRULDRDRRULLUULLLDDDRRURRDDDLLUURURDD",
  "signal-stack:66:12:ULLLULRURDUULLDRDDDDRRULLUURDUULLDRDRDUULLDUULLDDDRRUULRDDRUUULLLD",
  "cargo-spiral:63:13:LDLRURDLLLDLDDDRRRUULDLLUURURRRDULLLDDRDRDLURRRULDLLLRDLURRRULL",
  "final-dispatch:61:12:DUULLDRDRDULUURRRDDDDLLLDLLURRRUULUURRRDDDLRUUULLLDDRDULUURDR",
].map((row) => {
  const [id, expectedMoves, expectedPushes, moves] = row.split(":");
  return {
    expectedMoves: Number(expectedMoves),
    expectedPushes: Number(expectedPushes),
    id,
    moves,
  };
});

function drawLevelIndexes(seed: number, drawCount: number): readonly number[] {
  let bag = createCratePusherShuffleBag(seed);
  const indexes: number[] = [];
  for (let i = 0; i < drawCount; i += 1) {
    const draw = drawCratePusherShuffleBag(bag);
    indexes.push(draw.levelIndex);
    bag = draw.shuffleBag;
  }
  return indexes;
}

describe("Crate Pusher level catalog", () => {
  it("ships 20 unique, immutable, nontrivial levels", () => {
    const ids = new Set(CRATE_PUSHER_LEVELS.map((l) => l.id));
    const sigs = new Set(CRATE_PUSHER_LEVELS.map((l) => l.lines.join("\n")));

    expect(CRATE_PUSHER_LEVELS).toHaveLength(20);
    expect(ids.size).toBe(20);
    expect(sigs.size).toBe(20);
    expect(Object.isFrozen(CRATE_PUSHER_LEVELS)).toBe(true);

    for (const def of CRATE_PUSHER_LEVELS) {
      const level = parseCratePusherLevel(def.lines);
      expect(Object.isFrozen(def)).toBe(true);
      expect(Object.isFrozen(def.lines)).toBe(true);
      expect(level.rows).toBeGreaterThanOrEqual(7);
      expect(level.rows).toBeLessThanOrEqual(9);
      expect(level.columns).toBeGreaterThanOrEqual(7);
      expect(level.columns).toBeLessThanOrEqual(9);
      expect(level.initialCrates.size).toBeGreaterThanOrEqual(2);
      expect(level.initialCrates.size).toBeLessThanOrEqual(4);
      expect(isCratePusherSolved({ crates: level.initialCrates }, level)).toBe(
        false
      );
    }
  });

  it("contains intermediate, advanced, and expert routes", () => {
    const counts = { advanced: 0, expert: 0, intermediate: 0 };
    for (const level of CRATE_PUSHER_LEVELS) {
      counts[level.difficulty] += 1;
    }
    expect(counts).toEqual({ advanced: 11, expert: 5, intermediate: 4 });
  });

  it.each(VERIFIED_SOLUTIONS)("replays the verified solution for $id", ({
    expectedMoves,
    expectedPushes,
    id,
    moves,
  }) => {
    const definition = CRATE_PUSHER_LEVELS.find((l) => l.id === id);
    expect(definition).toBeDefined();
    if (!definition) {
      return;
    }

    const level = parseCratePusherLevel(definition.lines);
    const state = decodeDirections(moves).reduce(
      moveCratePusher,
      startCratePusher(createCratePusherState(level))
    );

    expect(moves).toHaveLength(expectedMoves);
    expect(state.phase).toBe("won");
    expect(state.moves).toBe(expectedMoves);
    expect(state.pushes).toBe(expectedPushes);
    expect(state.crates).toEqual(level.portals);
  });
});

describe("Crate Pusher shuffle bag", () => {
  it("is deterministic for a seed and changes sequence for another seed", () => {
    const first = drawLevelIndexes(404, 40);
    expect(drawLevelIndexes(404, 40)).toEqual(first);
    expect(drawLevelIndexes(405, 40)).not.toEqual(first);
  });

  it("draws every level once before repeating", () => {
    const n = CRATE_PUSHER_LEVELS.length;
    const indexes = drawLevelIndexes(404, 40);
    const firstCycle = indexes.slice(0, n);
    const secondCycle = indexes.slice(n);

    expect(new Set(firstCycle).size).toBe(n);
    expect(new Set(secondCycle).size).toBe(n);
    expect(firstCycle.at(-1)).not.toBe(secondCycle[0]);
  });

  it("does not mutate earlier bag snapshots while drawing", () => {
    const initialBag = createCratePusherShuffleBag(404);
    const initialOrder = [...initialBag.order];
    const firstDraw = drawCratePusherShuffleBag(initialBag);

    expect(Object.isFrozen(initialBag)).toBe(true);
    expect(Object.isFrozen(initialBag.order)).toBe(true);
    expect(initialBag.cursor).toBe(0);
    expect(initialBag.lastLevelIndex).toBeNull();
    expect(initialBag.order).toEqual(initialOrder);
    expect(firstDraw.shuffleBag.cursor).toBe(1);
    expect(firstDraw.shuffleBag.lastLevelIndex).toBe(firstDraw.levelIndex);
  });

  it("validates seeds and level counts", () => {
    expect(() => createCratePusherShuffleBag(Number.NaN)).toThrow(
      "safe integers"
    );
    expect(() => createCratePusherShuffleBag(1.5)).toThrow("safe integers");
    expect(() => createCratePusherShuffleBag(1, 0)).toThrow(
      "at least one level"
    );
  });
});
