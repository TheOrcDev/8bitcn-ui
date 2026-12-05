import { createChange, definePrimitive } from "@ui-sdk/core";

import {
  type CratePusherPhase,
  type CratePusherState,
  createCratePusherState,
  type Direction,
  isCratePusherSolved,
  moveCratePusher,
  type ParsedCratePusherLevel,
  parseCratePusherLevel,
  resetCratePusher,
  startCratePusher,
  undoCratePusher,
} from "@/lib/games/crate-pusher";
import {
  CRATE_PUSHER_LEVELS,
  type CratePusherShuffleBag,
  createCratePusherShuffleBag,
  drawCratePusherShuffleBag,
} from "@/lib/games/crate-pusher-levels";

export const CRATE_PUSHER_DIRECTIONS: readonly Direction[] = [
  "up",
  "down",
  "left",
  "right",
];

const KEY_DIRECTIONS: Readonly<Record<string, Direction | undefined>> = {
  a: "left",
  arrowdown: "down",
  arrowleft: "left",
  arrowright: "right",
  arrowup: "up",
  d: "right",
  s: "down",
  w: "up",
};

const INTERACTIVE_SELECTOR =
  "a, button, input, textarea, select, [contenteditable=''], [contenteditable='true']";

const PARSED_CRATE_PUSHER_LEVELS = Object.freeze(
  CRATE_PUSHER_LEVELS.map((level) => parseCratePusherLevel(level.lines))
);

export interface CratePusherOptions {
  /** A custom level (rows of `#`, ` `, `.`, `$`, `*`, `@`, `+`). Without it, the 20-puzzle catalog. */
  level?: readonly string[];
  /** Seeds the catalog's shuffled order, so sessions replay the same puzzles. */
  seed?: number;
}

export interface CratePusherPrimitiveState {
  /** The engine state: board, crates, player, history and the last announcement. */
  game: CratePusherState;
  moves: number;
  /** The catalog puzzle on the board (1–20), or `null` before the first draw and for custom levels. */
  puzzle: number | null;
  pushes: number;
  solved: boolean;
  status: CratePusherPhase;
}

export interface CratePusherHud {
  game: CratePusherState;
  puzzle: number | null;
}

function catalogLevel(index: number): ParsedCratePusherLevel {
  const level = PARSED_CRATE_PUSHER_LEVELS[index];
  if (!level) {
    throw new Error(`Crate Pusher puzzle ${index + 1} was not found.`);
  }
  return level;
}

function createRuntimeSeed(): number {
  const randomValue = new Uint32Array(1);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(randomValue);
    return randomValue[0] ?? 0;
  }
  return Math.floor(Math.random() * 4_294_967_296);
}

function puzzleAnnouncement(index: number): string {
  const definition = CRATE_PUSHER_LEVELS[index];
  if (!definition) {
    return "";
  }
  return `${definition.name}. Puzzle ${index + 1} of ${CRATE_PUSHER_LEVELS.length}. ${definition.difficulty} route loaded.`;
}

function initialGame(options: CratePusherOptions): CratePusherState {
  if (options.level) {
    return createCratePusherState(parseCratePusherLevel(options.level));
  }
  const state = createCratePusherState(catalogLevel(0));
  return {
    ...state,
    announcement: `${CRATE_PUSHER_LEVELS.length} puzzles ready. Select Start Shift to load a random route.`,
  };
}

function summarize(
  game: CratePusherState
): Omit<CratePusherPrimitiveState, "game" | "puzzle"> {
  return {
    moves: game.moves,
    pushes: game.pushes,
    solved: isCratePusherSolved(game, game.level),
    status: game.phase,
  };
}

function parseDirection(direction: unknown): Direction {
  const name = typeof direction === "string" ? direction.toLowerCase() : "";
  const found = CRATE_PUSHER_DIRECTIONS.find((entry) => entry === name);
  if (!found) {
    throw new Error(
      `No direction "${String(direction)}". Directions: ${CRATE_PUSHER_DIRECTIONS.join(", ")}.`
    );
  }
  return found;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return (
    target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
  );
}

/**
 * The 404 crate pusher as a primitive: a keyboard grid game on the
 * `lib/games/crate-pusher` engine. The catalog's 20 puzzles come from a
 * seeded shuffle bag; `start(puzzle)` loads one by number for agents and CI.
 */
export const cratePusher = definePrimitive({
  name: "crate-pusher",
  options: { level: "value", seed: "number" },
  controlled: ["moves", "pushes", "solved", "status", "puzzle"],
  state: (options: CratePusherOptions): CratePusherPrimitiveState => {
    const game = initialGame(options);
    return { game, puzzle: null, ...summarize(game) };
  },
  api: (context) => {
    const change = createChange(context);
    let shuffleBag: CratePusherShuffleBag | null = null;
    const catalogMode = () => !context.options().level;

    const commit = (game: CratePusherState, puzzle?: number | null) => {
      const next = summarize(game);
      const current = context.store.get();
      if (current.moves !== next.moves) {
        change("moves", next.moves, { reason: "move" });
      }
      context.store.set({
        ...next,
        game,
        ...(puzzle === undefined ? {} : { puzzle }),
      });
    };

    const focusBoard = () => {
      const board = context.element("board");
      if (board instanceof HTMLElement) {
        board.focus();
      }
    };

    const load = (index: number) => {
      const started = startCratePusher(resetCratePusher(catalogLevel(index)));
      commit(
        {
          ...started,
          announcement: `${puzzleAnnouncement(index)} ${started.announcement}`,
        },
        index + 1
      );
      focusBoard();
    };

    const drawNext = () => {
      const bag =
        shuffleBag ??
        createCratePusherShuffleBag(context.options().seed ?? createRuntimeSeed());
      const draw = drawCratePusherShuffleBag(bag);
      shuffleBag = draw.shuffleBag;
      load(draw.levelIndex);
    };

    const game = () => context.store.get().game;

    const step = (direction: Direction) => {
      const before = game();
      const after = moveCratePusher(before, direction);
      commit(after);
      return after.moves !== before.moves;
    };

    const restart = () => {
      commit(startCratePusher(resetCratePusher(game().level)));
      focusBoard();
    };

    return {
      /**
       * Starts the shift. In the catalog, loads puzzle `puzzle` (1–20) when
       * given, or the next puzzle from the shuffled queue.
       */
      start: (puzzle?: number) => {
        if (puzzle !== undefined) {
          if (!catalogMode()) {
            throw new Error(
              "This board plays a custom level; it has no catalog puzzles."
            );
          }
          if (
            !Number.isInteger(puzzle) ||
            puzzle < 1 ||
            puzzle > CRATE_PUSHER_LEVELS.length
          ) {
            throw new Error(
              `No puzzle ${String(puzzle)}. Puzzles: 1 to ${CRATE_PUSHER_LEVELS.length}.`
            );
          }
          load(puzzle - 1);
          return;
        }
        if (catalogMode() && context.store.get().puzzle === null) {
          drawNext();
          return;
        }
        commit(startCratePusher(game()));
        focusBoard();
      },
      /** Moves the courier one tile, pushing a crate in the way. Refused when blocked. */
      move: (direction: Direction) => {
        const parsed = parseDirection(direction);
        const status = game().phase;
        if (status === "idle") {
          throw new Error("The shift hasn't started. Start it first.");
        }
        if (status === "won") {
          throw new Error(
            "The route is already restored. Undo, reset or start another puzzle."
          );
        }
        if (!step(parsed)) {
          throw new Error(`Can't move ${parsed}: ${game().announcement}`);
        }
      },
      /** Takes back the last move. */
      undo: () => {
        if (game().history.length === 0) {
          throw new Error("Nothing to undo.");
        }
        commit(undoCratePusher(game()));
      },
      /** Restarts the current puzzle from its first position. */
      reset: () => {
        if (game().phase === "idle") {
          return;
        }
        restart();
      },
      /** Draws a different puzzle from the queue and starts it. */
      skip: () => drawNext(),
      /** The board's move: a blocked one only updates the announcement. */
      press: (direction: Direction) => {
        if (game().phase === "playing") {
          step(direction);
        }
      },
      keyDown: (event: KeyboardEvent, board: Element) => {
        if (
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.repeat ||
          event.target !== board ||
          isInteractiveTarget(event.target)
        ) {
          return;
        }

        const key = event.key.toLowerCase();
        const direction = KEY_DIRECTIONS[key];
        const status = game().phase;

        if (direction) {
          if (status !== "playing") {
            return;
          }
          event.preventDefault();
          step(direction);
          return;
        }
        if (key === "u" && status !== "idle") {
          event.preventDefault();
          commit(undoCratePusher(game()));
          return;
        }
        if (key === "r" && status !== "idle") {
          event.preventDefault();
          restart();
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot<Record<never, never>, CratePusherHud>({
      state: (state) => ({ game: state.game, puzzle: state.puzzle }),
      attrs: (state) => ({
        "data-solved": state.solved ? "" : undefined,
        "data-status": state.status,
      }),
    }),
    board: slot({
      attrs: (state) => ({
        "aria-keyshortcuts": "ArrowUp ArrowRight ArrowDown ArrowLeft W A S D U R",
        "data-phase": state.status,
        tabindex: "0",
      }),
      on: {
        keydown: (event, { api, el }) =>
          api.keyDown(event as KeyboardEvent, el as Element),
      },
    }),
  }),
  agent: { actions: ["start", "move", "undo", "reset"] },
});
