import { describe, expect, it } from "vitest";

import { bossOf, createGame, stepGame } from "@/lib/games/axe-trail/engine";
import { LEVELS } from "@/lib/games/axe-trail/levels";
import {
  consumePresses,
  createInput,
  type GameInput,
  type GameState,
} from "@/lib/games/axe-trail/world";

// A search bot plays every level through the real engine: short moves
// (run, jump, swing, wait), best-first towards the totem, and it never
// takes a hit. If it finds a way, a player can finish the level without
// losing a heart; if a level change makes that impossible, this fails.
// On the boss level it also has to bring the Rust Warden down first.

interface Move {
  frames: number;
  hold: Partial<GameInput>;
  /** Presses on a later frame (the chop-dash at the top of a jump). */
  later?: { at: number; press: Partial<GameInput> };
  name: string;
  /** Presses on the first frame only. */
  press: Partial<GameInput>;
}

const FRAMES = 10;

const MOVES: readonly Move[] = [
  { frames: FRAMES, hold: { right: true }, name: "R", press: {} },
  {
    frames: FRAMES,
    hold: { jumpHeld: true, right: true },
    name: "JR",
    press: { jumpPressed: true },
  },
  {
    frames: FRAMES,
    hold: { jumpHeld: true },
    name: "J",
    press: { jumpPressed: true },
  },
  {
    frames: FRAMES,
    hold: { right: true },
    name: "AR",
    press: { attackPressed: true },
  },
  { frames: FRAMES, hold: { left: true }, name: "L", press: {} },
  {
    frames: FRAMES,
    hold: { jumpHeld: true, left: true },
    name: "JL",
    press: { jumpPressed: true },
  },
  { frames: FRAMES, hold: {}, name: "W", press: {} },
  { frames: FRAMES, hold: {}, name: "A", press: { attackPressed: true } },
  {
    frames: FRAMES,
    hold: { left: true },
    name: "AL",
    press: { attackPressed: true },
  },
  {
    frames: FRAMES,
    hold: { right: true },
    name: "DR",
    press: { dashPressed: true },
  },
  {
    frames: FRAMES * 2,
    hold: { jumpHeld: true, right: true },
    later: { at: 8, press: { dashPressed: true } },
    name: "JDR",
    press: { jumpPressed: true },
  },
];

function apply(state: GameState, move: Move): void {
  const input: GameInput = { ...createInput(), ...move.hold, ...move.press };
  for (let i = 0; i < move.frames && state.status === "playing"; i++) {
    if (move.later?.at === i) {
      Object.assign(input, move.later.press);
    }
    stepGame(state, input);
    consumePresses(input);
    Object.assign(input, move.hold);
  }
  state.events.length = 0;
}

function keyOf(state: GameState): string {
  const p = state.player;
  const killed = state.enemies.filter((e) => !e.alive).length;
  const air = p.grounded ? "g" : Math.sign(Math.round(p.vy / 50));
  const boss = bossOf(state);
  const bossKey = boss
    ? `,${boss.hp},${boss.phase},${Math.round(boss.x / 6)},${Math.floor(boss.t / 10)}`
    : "";
  return `${Math.round(p.x / 3)},${Math.round(p.y / 3)},${air},${killed}${bossKey}`;
}

/** Further right is better; on the boss level, every hit counts for more. */
function scoreOf(state: GameState, moveCount: number): number {
  const boss = bossOf(state);
  let damage = 0;
  if (boss) {
    damage = boss.alive ? 3 - boss.hp : 3;
  }
  return state.player.x - moveCount * 0.5 + damage * 2000;
}

/** Best-first search; returns the moves that reach the totem, or null. */
function solve(def: (typeof LEVELS)[number], budget = 60_000) {
  const start = createGame(def);
  const seen = new Set([keyOf(start)]);
  const open: { moves: string[]; score: number; state: GameState }[] = [
    { moves: [], score: 0, state: start },
  ];
  for (let expanded = 0; expanded < budget && open.length > 0; expanded++) {
    // Pop the node furthest towards the goal (ties: fewer moves).
    let best = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].score > open[best].score) {
        best = i;
      }
    }
    const node = open.splice(best, 1)[0];
    for (const move of MOVES) {
      const next = structuredClone(node.state);
      apply(next, move);
      if (next.status === "won") {
        return [...node.moves, move.name];
      }
      const hurt = next.hearts < next.maxHearts || next.status !== "playing";
      const key = keyOf(next);
      if (hurt || seen.has(key)) {
        continue;
      }
      seen.add(key);
      const moves = [...node.moves, move.name];
      open.push({
        moves,
        score: scoreOf(next, moves.length),
        state: next,
      });
    }
  }
  return null;
}

describe("Axe Trail playthrough", () => {
  for (const def of LEVELS) {
    it(`${def.id} can be finished without losing a heart`, () => {
      const moves = solve(def);
      expect(moves, `no path found through ${def.id}`).not.toBeNull();
      // Replaying the moves in a fresh game wins too.
      const replay = createGame(def);
      for (const name of moves ?? []) {
        const move = MOVES.find((m) => m.name === name);
        if (move) {
          apply(replay, move);
        }
      }
      expect(replay.status).toBe("won");
      expect(bossOf(replay)?.alive ?? false).toBe(false);
      expect(replay.hearts).toBe(replay.maxHearts);
    }, 120_000);
  }
});
