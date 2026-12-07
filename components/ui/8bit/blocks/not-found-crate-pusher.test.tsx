import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import NotFoundCratePusher from "@/components/ui/8bit/blocks/not-found-crate-pusher";
import {
  decodeKeys,
  REGRESSION_LEVEL,
  REGRESSION_SOLUTION,
  SINGLE_CRATE_LEVEL,
  WARM_CIRCUIT_SOLUTION,
} from "@/lib/test-fixtures/games";

const CRATE_PUSHER_BOARD_PATTERN = /Crate Pusher .*board|Crate Pusher .*routes/;
const CRATE_PUSHER_GAME_BOARD_PATTERN = /Crate Pusher .*game board/;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const getBoard = () => screen.getByLabelText(CRATE_PUSHER_BOARD_PATTERN);
const btn = (name: string) => screen.getByRole("button", { name });
const renderFixedGame = () =>
  render(<NotFoundCratePusher level={REGRESSION_LEVEL} />);

function startGame(): HTMLElement {
  fireEvent.click(btn("START SHIFT"));
  return getBoard();
}

function solve(board: HTMLElement, solution: string): void {
  for (const key of decodeKeys(solution)) {
    fireEvent.keyDown(board, { key });
  }
}

function expectTexts(
  texts: readonly string[],
  scope: { getByText: (text: string) => HTMLElement } = screen
): void {
  for (const text of texts) {
    expect(scope.getByText(text)).toBeTruthy();
  }
}

describe("NotFoundCratePusher", () => {
  it("renders a useful 404 and the 20-puzzle queue before play", () => {
    render(<NotFoundCratePusher seed={11} />);

    expect(screen.getAllByText("404").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { level: 1, name: "404: CRATE RESCUE" })
    ).toBeTruthy();
    expectTexts([
      "Push every lost crate onto a portal across 20 randomized routes, or return home now.",
      "MOVES 0",
      "PUSHES 0",
      "PUZZLES 20",
      "LEVEL RANDOM",
      "PHASE IDLE",
    ]);
    expect(btn("START SHIFT")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "RETURN HOME" }).getAttribute("href")
    ).toBe("/");
    expect(screen.queryByRole("application")).toBeNull();
    expect(getBoard().getAttribute("aria-keyshortcuts")).toBe(
      "ArrowUp ArrowRight ArrowDown ArrowLeft W A S D U R"
    );
    expect(screen.getByRole("status").textContent).toContain(
      "20 puzzles ready"
    );
  });

  it("loads a seeded random puzzle only after Start and focuses it", () => {
    render(<NotFoundCratePusher seed={11} />);
    const board = startGame();

    expect(document.activeElement).toBe(board);
    expectTexts(["PUZZLE 1/20", "LEVEL INTERMEDIATE", "PHASE PLAYING"]);
    expect(board.getAttribute("aria-label")).toContain(
      "puzzle 1 of 20, intermediate"
    );
    expect(screen.getByRole("status").textContent).toContain(
      "Warm Circuit. Puzzle 1 of 20. intermediate route loaded."
    );
  });

  it("does not consume fallback randomness during server rendering", () => {
    const randomSpy = vi.spyOn(Math, "random");
    const firstMarkup = renderToString(<NotFoundCratePusher />);
    const secondMarkup = renderToString(<NotFoundCratePusher />);

    expect(randomSpy).not.toHaveBeenCalled();
    expect(firstMarkup).toBe(secondMarkup);
    expect(firstMarkup).toContain("PUZZLES");
    expect(firstMarkup).toContain("20");
  });

  it("focuses a custom game region when Start is selected", () => {
    renderFixedGame();
    const board = startGame();

    expect(document.activeElement).toBe(board);
    expectTexts(["PHASE PLAYING", "PUZZLE CUSTOM", "LEVEL CUSTOM"]);
    expect(screen.getByRole("status").textContent).toBe(
      "Shift started. Player row 5 column 5."
    );
  });

  it("ignores movement until the custom board is focused and active", () => {
    renderFixedGame();
    const board = getBoard();
    fireEvent.keyDown(document.body, { key: "ArrowUp" });
    board.focus();

    expect(fireEvent.keyDown(board, { key: "ArrowUp" })).toBe(true);
    expect(screen.getByText("MOVES 0")).toBeTruthy();

    startGame();
    expect(fireEvent.keyDown(board, { key: "ArrowUp" })).toBe(false);
    expectTexts(["MOVES 1", "PUSHES 1"]);
  });

  it("gives Arrow/WASD and D-pad input equivalent results", () => {
    const keyboardRender = renderFixedGame();
    fireEvent.keyDown(startGame(), { key: "w" });
    const keyboardAnnouncement = screen.getByRole("status").textContent;
    keyboardRender.unmount();

    renderFixedGame();
    startGame();
    fireEvent.click(btn("Move up"));

    expect(screen.getByRole("status").textContent).toBe(keyboardAnnouncement);
    expectTexts(["MOVES 1", "PUSHES 1"]);
  });

  it("leaves modified, repeated, and unrelated keys untouched", () => {
    renderFixedGame();
    const board = startGame();

    for (const init of [
      { ctrlKey: true, key: "ArrowLeft" },
      { key: "ArrowLeft", repeat: true },
      { key: "x" },
    ]) {
      expect(fireEvent.keyDown(board, init)).toBe(true);
    }
    expect(screen.getByText("MOVES 0")).toBeTruthy();
    expect(fireEvent.keyDown(board, { key: "ArrowLeft" })).toBe(false);
    expect(screen.getByText("MOVES 1")).toBeTruthy();
  });

  it("updates the HUD and announcement for Undo and Restart", () => {
    renderFixedGame();
    const board = startGame();
    fireEvent.keyDown(board, { key: "ArrowUp" });
    expectTexts(["MOVES 1", "PUSHES 1"]);

    fireEvent.click(btn("UNDO"));
    expectTexts(["MOVES 0", "PUSHES 0"]);
    expect(screen.getByRole("status").textContent).toBe("Move undone.");

    fireEvent.keyDown(board, { key: "ArrowUp" });
    fireEvent.click(btn("RESTART"));
    expectTexts(["MOVES 0", "PUSHES 0", "PHASE PLAYING"]);
    expect(screen.getByRole("status").textContent).toBe(
      "Shift started. Player row 5 column 5."
    );
  });

  it("keeps Home available before, during, and after custom-level victory", () => {
    renderFixedGame();
    expect(screen.getAllByRole("link", { name: "RETURN HOME" })).toHaveLength(
      1
    );

    const board = startGame();
    expect(screen.getAllByRole("link", { name: "RETURN HOME" })).toHaveLength(
      1
    );

    solve(board, REGRESSION_SOLUTION);
    expectTexts([
      "ROUTE RESTORED",
      "MOVES 16",
      "PUSHES 6",
      "PORTALS 3/3",
      "PHASE WON",
    ]);
    expect(screen.getAllByRole("link", { name: "RETURN HOME" })).toHaveLength(
      2
    );
    expect(btn("PLAY AGAIN")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "NEXT RANDOM PUZZLE" })
    ).toBeNull();
  });

  it("restarts the same random puzzle and skips to a different clean one", () => {
    render(<NotFoundCratePusher seed={11} />);
    fireEvent.keyDown(startGame(), { key: "ArrowUp" });
    expect(screen.getByText("MOVES 1")).toBeTruthy();

    fireEvent.click(btn("RESTART"));
    expectTexts(["PUZZLE 1/20", "MOVES 0", "PHASE PLAYING"]);

    fireEvent.click(btn("SKIP PUZZLE"));
    expect(document.activeElement).toBe(getBoard());
    expectTexts([
      "PUZZLE 18/20",
      "LEVEL EXPERT",
      "MOVES 0",
      "PUSHES 0",
      "PHASE PLAYING",
    ]);
    expect(screen.getByRole("status").textContent).toContain(
      "Signal Stack. Puzzle 18 of 20."
    );
  });

  it("replays the same solved puzzle or advances to the next random one", () => {
    render(<NotFoundCratePusher seed={11} />);
    solve(startGame(), WARM_CIRCUIT_SOLUTION);
    expectTexts(["PUZZLE 1/20", "MOVES 20", "PUSHES 8", "PHASE WON"]);

    fireEvent.click(btn("PLAY AGAIN"));
    expectTexts(["PUZZLE 1/20", "MOVES 0", "PHASE PLAYING"]);

    solve(getBoard(), WARM_CIRCUIT_SOLUTION);
    fireEvent.click(btn("NEXT RANDOM PUZZLE"));
    expect(document.activeElement).toBe(getBoard());
    expectTexts(["PUZZLE 18/20", "MOVES 0", "PHASE PLAYING"]);
  });

  it("preserves equivalent custom levels and resets changed custom levels", () => {
    const { rerender } = render(
      <NotFoundCratePusher level={[...REGRESSION_LEVEL]} />
    );
    fireEvent.keyDown(startGame(), { key: "ArrowLeft" });
    expect(screen.getByText("MOVES 1")).toBeTruthy();

    rerender(
      <NotFoundCratePusher level={REGRESSION_LEVEL.map((row) => `${row}`)} />
    );
    expectTexts(["MOVES 1", "PHASE PLAYING"]);

    rerender(<NotFoundCratePusher level={SINGLE_CRATE_LEVEL} />);
    expectTexts(["MOVES 0", "PUSHES 0", "PORTALS 0/1", "PHASE IDLE"]);
    expect(btn("START SHIFT")).toBeTruthy();
  });

  it("preserves a seeded session until the seed changes", () => {
    const { rerender } = render(<NotFoundCratePusher seed={11} />);
    fireEvent.keyDown(startGame(), { key: "ArrowUp" });

    rerender(<NotFoundCratePusher seed={11} />);
    expectTexts(["PUZZLE 1/20", "MOVES 1"]);

    rerender(<NotFoundCratePusher seed={12} />);
    expectTexts(["PUZZLES 20", "MOVES 0", "PHASE IDLE"]);
  });

  it("keeps two mounted random games isolated", () => {
    render(
      <>
        <div data-testid="first-game">
          <NotFoundCratePusher seed={11} />
        </div>
        <div data-testid="second-game">
          <NotFoundCratePusher seed={11} />
        </div>
      </>
    );
    const firstGame = within(screen.getByTestId("first-game"));
    const secondGame = within(screen.getByTestId("second-game"));
    fireEvent.click(firstGame.getByRole("button", { name: "START SHIFT" }));
    fireEvent.keyDown(
      firstGame.getByLabelText(CRATE_PUSHER_GAME_BOARD_PATTERN),
      { key: "ArrowUp" }
    );

    expectTexts(["MOVES 1", "PUZZLE 1/20", "PHASE PLAYING"], firstGame);
    expectTexts(["MOVES 0", "PUZZLES 20", "PHASE IDLE"], secondGame);
  });
});
