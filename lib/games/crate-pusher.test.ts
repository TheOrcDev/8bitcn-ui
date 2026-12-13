// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  createCratePusherState,
  formatCratePusherPosition,
  isCratePusherSolved,
  moveCratePusher,
  type PositionKey,
  parseCratePusherLevel,
  resetCratePusher,
  startCratePusher,
  undoCratePusher,
} from "@/lib/games/crate-pusher";
import {
  decodeDirections,
  REGRESSION_LEVEL,
  REGRESSION_SOLUTION,
  SINGLE_CRATE_LEVEL,
} from "@/lib/test-fixtures/games";

const pos = (row: number, column: number): PositionKey => `${row}:${column}`;

function createStartedState(lines: readonly string[] = REGRESSION_LEVEL) {
  const level = parseCratePusherLevel(lines);
  return { level, state: startCratePusher(createCratePusherState(level)) };
}

const INVALID_LEVELS: readonly [string, readonly string[] | string, string][] =
  [
    ["too few rows", "####|####|####", "between 4 and 16 rows"],
    [
      "too many rows",
      Array.from({ length: 17 }, () => "####"),
      "between 4 and 16 rows",
    ],
    ["too few columns", "###|###|###|###", "between 4 and 16 columns"],
    [
      "too many columns",
      Array.from({ length: 4 }, () => "#".repeat(17)),
      "between 4 and 16 columns",
    ],
    ["unequal rows", "#####|#@$.#|####|#####", "same length"],
    [
      "an unsupported character",
      "#####|#@x.#|# $ #|#####",
      'Unsupported crate pusher tile "x"',
    ],
    ["a missing player", "#####|# . #|# $ #|#####", "exactly one player"],
    ["multiple players", "#####|#@@ #|#$. #|#####", "exactly one player"],
    ["zero crates", "#####|# @ #|# . #|#####", "at least one crate"],
    [
      "unequal crate and portal counts",
      "#####|# @ #|# $ #|#.. #|#####",
      "equal crate and portal counts",
    ],
    ["an open perimeter", "#####|# @ #|#$. #|## ##", "perimeter must be walls"],
  ];

describe("parseCratePusherLevel", () => {
  it("parses every supported level symbol", () => {
    const level = parseCratePusherLevel(
      "######|# +* #|#$$$ #|# .. #|######".split("|")
    );

    expect(level.rows).toBe(5);
    expect(level.columns).toBe(6);
    expect(level.initialPlayer).toBe(pos(1, 2));
    expect(level.initialCrates).toEqual(
      new Set([pos(1, 3), pos(2, 1), pos(2, 2), pos(2, 3)])
    );
    expect(level.portals).toEqual(
      new Set([pos(1, 2), pos(1, 3), pos(3, 2), pos(3, 3)])
    );
    expect(level.walls.has(pos(0, 0))).toBe(true);
    expect(parseCratePusherLevel(SINGLE_CRATE_LEVEL).initialPlayer).toBe(
      pos(3, 2)
    );
  });

  it.each(INVALID_LEVELS)("rejects %s", (_name, level, expected) => {
    const rows = typeof level === "string" ? level.split("|") : level;
    expect(() => parseCratePusherLevel(rows)).toThrow(expected);
  });
});

describe("crate pusher movement", () => {
  it("starts a shift and walks onto floor", () => {
    const { state } = createStartedState();
    const walked = moveCratePusher(state, "left");

    expect(state.phase).toBe("playing");
    expect(state.announcement).toBe("Shift started. Player row 5 column 5.");
    expect(walked.player).toBe(pos(4, 3));
    expect(walked.moves).toBe(1);
    expect(walked.pushes).toBe(0);
    expect(walked.history).toHaveLength(1);
    expect(walked.crates).toBe(state.crates);
    expect(walked.announcement).toBe(
      "Moved left. Player row 5 column 4. Portals 0 of 3."
    );
  });

  it("rejects wall and out-of-bounds movement", () => {
    const { state } = createStartedState();
    const wallBlocked = moveCratePusher(state, "down");
    const edgeBlocked = moveCratePusher({ ...state, player: pos(0, 1) }, "up");

    expect(wallBlocked.player).toBe(state.player);
    expect(wallBlocked.moves).toBe(0);
    expect(wallBlocked.history).toBe(state.history);
    expect(wallBlocked.announcement).toBe("Blocked by a wall.");
    expect(edgeBlocked.moves).toBe(0);
    expect(edgeBlocked.announcement).toBe("Blocked by the edge of the board.");
  });

  it("pushes a crate without mutating prior sets", () => {
    const { level, state } = createStartedState();
    const initialCrates = new Set(state.crates);
    const pushed = moveCratePusher(state, "up");

    expect(pushed.player).toBe(pos(3, 4));
    expect(pushed.crates.has(pos(2, 4))).toBe(true);
    expect(pushed.crates.has(pos(3, 4))).toBe(false);
    expect(pushed.moves).toBe(1);
    expect(pushed.pushes).toBe(1);
    expect(pushed.crates).not.toBe(state.crates);
    expect(state.crates).toEqual(initialCrates);
    expect(level.initialCrates).toEqual(initialCrates);
  });

  it("rejects pushing a crate into a wall or another crate", () => {
    for (const board of [
      "#####|#$@ #|# . #|#####",
      "######|# .. #|# $$@#|#    #|######",
    ]) {
      const blocked = moveCratePusher(
        createStartedState(board.split("|")).state,
        "left"
      );
      expect(blocked.moves).toBe(0);
      expect(blocked.pushes).toBe(0);
      expect(blocked.announcement).toBe("That crate cannot be pushed.");
    }
  });

  it("moves crates onto and off portals", () => {
    const won = moveCratePusher(
      createStartedState(SINGLE_CRATE_LEVEL).state,
      "up"
    );
    const movedOff = moveCratePusher(
      createStartedState("#######|#     #|# * . #|# @ $ #|#######".split("|"))
        .state,
      "up"
    );

    expect(won.crates.has(pos(1, 2))).toBe(true);
    expect(won.phase).toBe("won");
    expect(movedOff.crates.has(pos(2, 2))).toBe(false);
    expect(movedOff.crates.has(pos(1, 2))).toBe(true);
    expect(movedOff.phase).toBe("playing");
  });

  it("does not change counters, history, or positions for invalid input", () => {
    const { state } = createStartedState();
    const blocked = moveCratePusher(state, "down");

    expect(blocked.player).toBe(state.player);
    expect(blocked.crates).toBe(state.crates);
    expect(blocked.moves).toBe(state.moves);
    expect(blocked.pushes).toBe(state.pushes);
    expect(blocked.history).toBe(state.history);
  });

  it("freezes movement after victory", () => {
    const won = moveCratePusher(
      createStartedState(SINGLE_CRATE_LEVEL).state,
      "up"
    );
    expect(moveCratePusher(won, "left")).toBe(won);
  });
});

describe("crate pusher history and completion", () => {
  it("undoes a walk, a push, and a winning move", () => {
    const started = createStartedState().state;
    const walkUndone = undoCratePusher(moveCratePusher(started, "left"));
    const pushUndone = undoCratePusher(moveCratePusher(started, "up"));
    const winningStarted = createStartedState(SINGLE_CRATE_LEVEL).state;
    const winUndone = undoCratePusher(moveCratePusher(winningStarted, "up"));

    expect(walkUndone.player).toBe(started.player);
    expect(walkUndone.moves).toBe(0);
    expect(pushUndone.crates).toEqual(started.crates);
    expect(pushUndone.pushes).toBe(0);
    expect(winUndone.phase).toBe("playing");
    expect(winUndone.crates).toEqual(winningStarted.crates);
    expect(winUndone.announcement).toBe("Move undone.");
  });

  it("reports an empty undo without changing game data", () => {
    const { state } = createStartedState();
    const undone = undoCratePusher(state);

    expect(undone.player).toBe(state.player);
    expect(undone.crates).toBe(state.crates);
    expect(undone.history).toBe(state.history);
    expect(undone.announcement).toBe("Nothing to undo.");
  });

  it("resets the exact level and clears counters and history", () => {
    const { level, state } = createStartedState();
    const moved = moveCratePusher(state, "up");
    const reset = resetCratePusher(level);

    expect(moved.moves).toBe(1);
    expect(reset.player).toBe(level.initialPlayer);
    expect(reset.crates).toEqual(level.initialCrates);
    expect(reset.moves).toBe(0);
    expect(reset.pushes).toBe(0);
    expect(reset.history).toHaveLength(0);
    expect(reset.phase).toBe("idle");
  });

  it("caps history at 128 successful moves", () => {
    let moved = createStartedState().state;
    for (let move = 0; move < 130; move += 1) {
      moved = moveCratePusher(moved, move % 2 === 0 ? "left" : "right");
    }

    expect(moved.moves).toBe(130);
    expect(moved.history).toHaveLength(128);
    expect(moved.history[0]?.moves).toBe(2);
  });

  it("solves the regression board with the exact 16-move sequence", () => {
    const { level, state } = createStartedState();
    const solved = decodeDirections(REGRESSION_SOLUTION).reduce(
      moveCratePusher,
      state
    );

    expect(isCratePusherSolved(solved, level)).toBe(true);
    expect(solved.phase).toBe("won");
    expect(solved.moves).toBe(16);
    expect(solved.pushes).toBe(6);
    expect(solved.announcement).toBe(
      "Route restored in 16 moves and 6 pushes."
    );
  });
});

describe("formatCratePusherPosition", () => {
  it("formats zero-based position keys as one-based row and column text", () => {
    expect(formatCratePusherPosition(pos(4, 4))).toBe("row 5 column 5");
  });

  it("rejects malformed position keys", () => {
    expect(() =>
      formatCratePusherPosition("not-a-position" as PositionKey)
    ).toThrow("Invalid crate pusher position");
  });
});
