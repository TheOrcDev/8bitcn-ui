import { checkServer } from "@ui-sdk/core/testing";
import { describe, expect, it } from "vitest";

import { cratePusher } from "@/components/ui/8bit/primitives/crate-pusher";
import type { Direction } from "@/lib/games/crate-pusher";
import {
  decodeDirections,
  SINGLE_CRATE_LEVEL,
  WARM_CIRCUIT_SOLUTION,
} from "@/lib/test-fixtures/games";
import { createPrimitiveHarness } from "@/lib/test-fixtures/primitives";

const MARKUP = `<root aria-label="Crate Pusher"><board as="fieldset" aria-label="Crate Pusher game board"></board></root>`;
const play = createPrimitiveHarness(cratePusher, MARKUP);

function solveWarmCircuit(game: ReturnType<typeof play>): void {
  for (const dir of decodeDirections(WARM_CIRCUIT_SOLUTION)) {
    game.api.move(dir);
  }
}

describe("crate-pusher primitive", () => {
  it("renders on the server without drawing a random puzzle", () => {
    const html = checkServer(cratePusher, {}, MARKUP);
    for (const snippet of [
      'data-slot="crate-pusher"',
      'data-status="idle"',
      'data-slot="crate-pusher-board"',
      'tabindex="0"',
    ]) {
      expect(html).toContain(snippet);
    }
  });

  it("starts idle with no puzzle drawn", () => {
    expect(play().state).toMatchObject({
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

    const custom = play({ level: SINGLE_CRATE_LEVEL });
    expect(() => custom.api.start(1)).toThrow("custom level");
    custom.api.start();
    custom.api.move("up");
    expect(custom.state).toMatchObject({ moves: 1, solved: true });
  });

  it("moves with the arrow keys and undoes with U on the focused board", async () => {
    const game = play({ level: SINGLE_CRATE_LEVEL });
    game.api.start();
    (game.part("board") as HTMLElement).focus();

    await game.keys("ArrowUp");
    expect(game.state).toMatchObject({ moves: 1, solved: true });

    await game.keys("u");
    expect(game.state).toMatchObject({ moves: 0, solved: false });
  });
});
