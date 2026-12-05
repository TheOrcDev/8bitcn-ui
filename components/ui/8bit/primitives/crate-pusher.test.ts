import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import {
  type CratePusherOptions,
  cratePusher,
} from "@/components/ui/8bit/primitives/crate-pusher";
import type { Direction } from "@/lib/games/crate-pusher";

const MARKUP = `<root aria-label="Crate Pusher"><board as="fieldset" aria-label="Crate Pusher game board"></board></root>`;

/** Warm Circuit, puzzle 1 of the catalog. */
const WARM_CIRCUIT_SOLUTION = "URULULLDDRLURDRLURRD";
const DIRECTIONS: Readonly<Record<string, Direction>> = {
  D: "down",
  L: "left",
  R: "right",
  U: "up",
};

const TINY_LEVEL = ["#####", "# . #", "# $ #", "# @ #", "#####"] as const;

type Mounted = ReturnType<typeof mount<typeof cratePusher>>;

let mounted: Mounted | undefined;

function play(options: CratePusherOptions = {}): Mounted {
  mounted = mount(cratePusher, options, MARKUP);
  return mounted;
}

function solveWarmCircuit(game: Mounted): void {
  for (const letter of WARM_CIRCUIT_SOLUTION) {
    game.api.move(DIRECTIONS[letter] as Direction);
  }
}

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
});

describe("crate-pusher primitive", () => {
  it("renders on the server without drawing a random puzzle", () => {
    const html = checkServer(cratePusher, {}, MARKUP);

    expect(html).toContain('data-slot="crate-pusher"');
    expect(html).toContain('data-status="idle"');
    expect(html).toContain('data-slot="crate-pusher-board"');
    expect(html).toContain('tabindex="0"');
  });

  it("starts idle with no puzzle drawn", () => {
    const game = play();

    expect(game.state).toMatchObject({
      moves: 0,
      puzzle: null,
      solved: false,
      status: "idle",
    });
  });

  it("solves puzzle 1 with a fixed move list", () => {
    const game = play();
    game.api.start(1);
    expect(game.state).toMatchObject({ puzzle: 1, status: "playing" });

    solveWarmCircuit(game);

    expect(game.state).toMatchObject({
      moves: 20,
      solved: true,
      status: "won",
    });
  });

  it("refuses blocked moves, unknown directions and moves before the start", () => {
    const game = play();

    expect(() => game.api.move("up")).toThrow("Start it first");
    game.api.start(1);
    expect(() => game.api.move("left")).toThrow("Blocked by a wall");
    expect(() => game.api.move("north" as Direction)).toThrow(
      'No direction "north"'
    );
    expect(game.state.moves).toBe(0);
  });

  it("undoes the last move and resets the puzzle", () => {
    const game = play();
    game.api.start(1);
    solveWarmCircuit(game);

    game.api.undo();
    expect(game.state).toMatchObject({
      moves: 19,
      solved: false,
      status: "playing",
    });

    game.api.reset();
    expect(game.state).toMatchObject({ moves: 0, pushes: 0, puzzle: 1 });
    expect(() => game.api.undo()).toThrow("Nothing to undo");
  });

  it("draws the same queue for the same seed", () => {
    const first = play({ seed: 11 });
    first.api.start();
    const firstPuzzle = first.state.puzzle;
    first.unmount();

    const second = play({ seed: 11 });
    second.api.start();

    expect(second.state.puzzle).toBe(firstPuzzle);
    expect(firstPuzzle).toBe(1);
  });

  it("rejects catalog puzzles out of range or on a custom level", () => {
    const game = play();
    expect(() => game.api.start(21)).toThrow("No puzzle 21");
    game.unmount();

    const custom = play({ level: TINY_LEVEL });
    expect(() => custom.api.start(1)).toThrow("custom level");
    custom.api.start();
    custom.api.move("up");
    expect(custom.state).toMatchObject({ moves: 1, solved: true });
  });

  it("moves with the arrow keys and undoes with U on the focused board", async () => {
    const game = play({ level: TINY_LEVEL });
    game.api.start();
    (game.part("board") as HTMLElement).focus();

    await game.keys("ArrowUp");
    expect(game.state).toMatchObject({ moves: 1, solved: true });

    await game.keys("u");
    expect(game.state).toMatchObject({ moves: 0, solved: false });
  });
});
