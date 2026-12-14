import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotFoundBrickBreaker } from "@/components/ui/8bit/blocks/not-found-brick-breaker";
import {
  createCanvasContext,
  mockRect,
  type RafHarness,
  stubCanvasContext,
  stubMatchMedia,
  stubRaf,
} from "@/lib/test-fixtures/dom";

const ERROR_HEADING_PATTERN = /ERROR 404\s*BREAK OUT OF HERE/;
const PALETTE_TOKENS = [
  "--accent",
  "--background",
  "--border",
  "--foreground",
  "--muted",
  "--primary",
  "--secondary",
] as const;

vi.mock("next/link", () => ({
  default: ({ children, ...props }: ComponentProps<"a">) => (
    <a {...props}>{children}</a>
  ),
}));

let canvasContext: CanvasRenderingContext2D;
let raf: RafHarness;

const btn = (name: string) => screen.getByRole("button", { name });
const paletteOf = (prefix: string) =>
  Object.fromEntries(PALETTE_TOKENS.map((t) => [t, `${prefix}-${t.slice(2)}`]));

function mountGame(mode: "idle" | "ready" | "playing" = "idle") {
  const view = render(<NotFoundBrickBreaker />);
  const playfield = screen.getByTestId("brick-breaker-playfield");
  if (mode !== "idle") {
    fireEvent.click(btn("START GAME"));
  }
  if (mode === "playing") {
    fireEvent.click(btn("LAUNCH"));
  }
  return { playfield, view };
}

const movePointer = (el: Element, clientX: number, pointerId = 1) =>
  fireEvent.pointerMove(el, { clientX, pointerId, pointerType: "mouse" });

function stepTwoFrames() {
  raf.runNextFrame(0);
  raf.runNextFrame(50);
}

const lastPaddleX = () =>
  vi
    .mocked(canvasContext.fillRect)
    .mock.calls.filter((c) => c[2] === 72 && c[3] === 8)
    .at(-1)?.[0];

const lastBallX = () =>
  Number(vi.mocked(canvasContext.arc).mock.calls.at(-1)?.[0] ?? 240);

beforeEach(() => {
  canvasContext = createCanvasContext();
  stubCanvasContext(canvasContext);
  raf = stubRaf();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("NotFoundBrickBreaker", () => {
  it("paints from the playfield palette instead of document-level colors", () => {
    const rootPalette = paletteOf("root");
    const playfieldPalette = paletteOf("playfield");
    const paintedRects: string[] = [];

    vi.spyOn(window, "getComputedStyle").mockImplementation((el) => {
      const palette =
        el instanceof HTMLCanvasElement ? playfieldPalette : rootPalette;
      return {
        getPropertyValue: (token: string) => palette[token] ?? "",
      } as CSSStyleDeclaration;
    });
    vi.mocked(canvasContext.fillRect).mockImplementation(() => {
      paintedRects.push(String(canvasContext.fillStyle));
    });

    render(<NotFoundBrickBreaker />);

    expect(paintedRects[0]).toBe("playfield-background");
    expect(paintedRects.includes("root-background")).toBe(false);
  });

  it("renders the complete non-canvas 404 experience before play", () => {
    const { playfield, view } = mountGame();

    expect(
      screen.getByRole("heading", { level: 1, name: ERROR_HEADING_PATTERN })
    ).toBeTruthy();
    for (const text of [
      "ERROR 404",
      "LOST ROUTE",
      "SCORE 000",
      "LIVES 3",
      "WAITING",
    ]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
    expect(btn("START GAME")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "RETURN HOME" }).getAttribute("href")
    ).toBe("/");
    expect(playfield.getAttribute("aria-keyshortcuts")).toBe(
      "ArrowLeft ArrowRight A D Space P Escape R"
    );
    expect(view.container.querySelector('[role="application"]')).toBeNull();
  });

  it("focuses the playfield on start and scopes keyboard handling to it", () => {
    const outsideInput = document.createElement("input");
    document.body.append(outsideInput);
    const { playfield } = mountGame();

    expect(fireEvent.keyDown(outsideInput, { key: "ArrowLeft" })).toBe(true);
    fireEvent.click(btn("START GAME"));

    expect(document.activeElement).toBe(playfield);
    expect(screen.getByText("READY")).toBeTruthy();
    expect(btn("LAUNCH")).toBeTruthy();
  });

  it.each([
    [
      "native playfield activation",
      async (el: HTMLElement) => {
        fireEvent.click(el);
      },
    ],
    [
      "each Space activation",
      async (el: HTMLElement) => {
        const user = userEvent.setup();
        el.focus();
        await user.keyboard(" ");
      },
    ],
  ])("advances one pre-play phase per %s", async (_label, trigger) => {
    const { playfield } = mountGame();
    await trigger(playfield);
    expect(screen.getByText("READY")).toBeTruthy();
    expect(raf.frames.size).toBe(0);

    await trigger(playfield);
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);
  });

  it("does not pause after a ready-state pointer launch clicks", () => {
    const { playfield } = mountGame("ready");
    fireEvent.pointerDown(playfield, {
      button: 0,
      clientX: 240,
      pointerId: 7,
      pointerType: "mouse",
    });
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);

    fireEvent.click(playfield);
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);
  });

  it("suppresses repeated phase actions without toggling twice", () => {
    const { playfield } = mountGame("playing");
    expect(fireEvent.keyDown(playfield, { key: "p", repeat: true })).toBe(
      false
    );
    expect(screen.getByText("PLAYING")).toBeTruthy();
  });

  it("leaves modified movement shortcuts to the browser", () => {
    const { playfield } = mountGame("ready");
    for (const modifier of [
      { altKey: true },
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
    ]) {
      expect(
        fireEvent.keyDown(playfield, { key: "ArrowLeft", ...modifier })
      ).toBe(true);
      expect(
        fireEvent.keyUp(playfield, { key: "ArrowLeft", ...modifier })
      ).toBe(true);
    }
  });

  it("starts one loop, pauses it, and resumes with a fresh frame", () => {
    const { playfield } = mountGame("ready");
    fireEvent.keyDown(playfield, { key: " " });
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);

    fireEvent.keyDown(playfield, { key: "p" });
    expect(screen.getByText("PAUSED")).toBeTruthy();
    expect(raf.frames.size).toBe(0);

    fireEvent.keyDown(playfield, { key: "p" });
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);
  });

  it("maps pointer positions into logical board coordinates at any width", () => {
    const { playfield } = mountGame("ready");
    for (const [[x, y, w, h], clientX, expectedX] of [
      [[100, 100, 240, 160], 220, 204],
      [[0, 0, 960, 640], 960, 408],
    ] as const) {
      mockRect(playfield, x, y, w, h);
      movePointer(playfield, clientX);
      expect(lastPaddleX()).toBe(expectedX);
    }
  });

  it("clears uncaptured pointer hover when the pointer leaves", () => {
    const { playfield } = mountGame("playing");
    mockRect(playfield, 0, 0, 480, 320);
    movePointer(playfield, 0);
    fireEvent.pointerLeave(playfield, { pointerId: 1, pointerType: "mouse" });
    vi.mocked(canvasContext.fillRect).mockClear();

    stepTwoFrames();
    expect(lastPaddleX()).toBe(204);
  });

  it("starts, launches, and keeps captured thumb drag control", () => {
    const { playfield } = mountGame();
    const captured = new Set<number>();
    const setPointerCapture = vi.fn((id: number) => captured.add(id));
    const releasePointerCapture = vi.fn((id: number) => captured.delete(id));
    mockRect(playfield, 0, 0, 480, 320);
    Object.defineProperties(playfield, {
      hasPointerCapture: {
        configurable: true,
        value: (id: number) => captured.has(id),
      },
      releasePointerCapture: {
        configurable: true,
        value: releasePointerCapture,
      },
      setPointerCapture: { configurable: true, value: setPointerCapture },
    });

    fireEvent.pointerDown(playfield, {
      button: 0,
      clientX: 0,
      pointerId: 7,
      pointerType: "touch",
    });
    expect(screen.getByText("PLAYING")).toBeTruthy();
    expect(btn("PAUSE")).toBeTruthy();
    expect(raf.frames.size).toBe(1);

    fireEvent.pointerLeave(playfield, { pointerId: 7, pointerType: "touch" });
    vi.mocked(canvasContext.fillRect).mockClear();
    stepTwoFrames();

    expect(setPointerCapture).toHaveBeenCalledWith(7);
    expect(lastPaddleX()).toBe(0);

    fireEvent.pointerUp(playfield, {
      button: 0,
      pointerId: 7,
      pointerType: "touch",
    });
    expect(releasePointerCapture).toHaveBeenCalledWith(7);
  });

  it("hands control from pointer hover to the keyboard immediately", () => {
    const { playfield } = mountGame("playing");
    mockRect(playfield, 0, 0, 480, 320);
    movePointer(playfield, 0);
    vi.mocked(canvasContext.fillRect).mockClear();

    fireEvent.keyDown(playfield, { key: "ArrowRight" });
    stepTwoFrames();
    fireEvent.keyUp(playfield, { key: "ArrowRight" });
    expect(lastPaddleX()).toBeGreaterThan(204);
  });

  it("does not render explicit direction buttons", () => {
    render(<NotFoundBrickBreaker />);
    expect(
      screen.queryByRole("button", { name: "Move paddle left" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Move paddle right" })
    ).toBeNull();
  });

  it("keeps held keyboard movement after removing direction buttons", () => {
    const { playfield } = mountGame("playing");
    vi.mocked(canvasContext.fillRect).mockClear();

    fireEvent.keyDown(playfield, { key: "ArrowLeft" });
    stepTwoFrames();
    fireEvent.keyUp(playfield, { key: "ArrowLeft" });

    expect(lastPaddleX()).toBeLessThan(204);
    expect(document.activeElement).toBe(playfield);
  });

  it("pauses and clears the loop when the tab becomes hidden", () => {
    const { playfield } = mountGame("ready");
    fireEvent.keyDown(playfield, { key: " " });

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    fireEvent(document, new Event("visibilitychange"));

    expect(screen.getByText("PAUSED")).toBeTruthy();
    expect(raf.frames.size).toBe(0);
    expect(
      screen.getByText("Game paused because this tab is hidden.")
    ).toBeTruthy();

    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "visible",
    });
  });

  it("keeps mounted games on independent loops and inputs", () => {
    render(
      <>
        <NotFoundBrickBreaker data-testid="first-game" />
        <NotFoundBrickBreaker data-testid="second-game" />
      </>
    );
    const firstGame = screen.getByTestId("first-game");
    const secondGame = screen.getByTestId("second-game");

    for (const game of [firstGame, secondGame]) {
      fireEvent.click(within(game).getByRole("button", { name: "START GAME" }));
      fireEvent.click(within(game).getByRole("button", { name: "LAUNCH" }));
    }
    expect(raf.frames.size).toBe(2);

    fireEvent.keyDown(
      within(firstGame).getByTestId("brick-breaker-playfield"),
      { key: "p" }
    );

    expect(within(firstGame).getByText("PAUSED")).toBeTruthy();
    expect(within(secondGame).getByText("PLAYING")).toBeTruthy();
    expect(raf.frames.size).toBe(1);
  });

  it("never retains duplicate loops through Strict Mode cleanup", () => {
    const view = render(
      <StrictMode>
        <NotFoundBrickBreaker />
      </StrictMode>
    );
    const playfield = screen.getByTestId("brick-breaker-playfield");
    fireEvent.click(btn("START GAME"));
    fireEvent.keyDown(playfield, { key: " " });

    expect(raf.frames.size).toBe(1);
    view.unmount();
    expect(raf.frames.size).toBe(0);
  });

  it("keeps reduced-motion mode free of automatic or decorative motion", () => {
    stubMatchMedia(true, "(prefers-reduced-motion: reduce)");
    const view = render(<NotFoundBrickBreaker />);

    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(
      view.container.querySelector(
        "[class*='animate-'], [data-particle], [data-flash]"
      )
    ).toBeNull();
  });

  it("offers Play Again and Home after all three balls are lost", () => {
    const { playfield } = mountGame("ready");
    mockRect(playfield, 0, 0, 480, 320);
    let timestamp = 0;

    for (let life = 3; life > 0; life -= 1) {
      fireEvent.click(btn("LAUNCH"));
      let frames = 0;
      while (raf.frames.size > 0 && frames < 300) {
        timestamp += 50;
        act(() => raf.runNextFrame(timestamp));
        movePointer(playfield, lastBallX() < 240 ? 480 : 0, 12);
        frames += 1;
      }
      expect(frames).toBeLessThan(300);
    }

    expect(screen.getByText("NO SIGNAL")).toBeTruthy();
    expect(btn("PLAY AGAIN")).toBeTruthy();
    expect(screen.getByRole("link", { name: "RETURN HOME" })).toBeTruthy();

    fireEvent.click(btn("PLAY AGAIN"));
    for (const text of ["READY", "LIVES 3", "SCORE 000"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it("reaches ROUTE RESTORED and score 404 through the live loop", () => {
    const { playfield } = mountGame("playing");
    mockRect(playfield, 0, 0, 480, 320);
    let frames = 0;
    let timestamp = 0;

    while (!screen.queryByText("ROUTE RESTORED") && frames < 5000) {
      if (raf.frames.size === 0) {
        const relaunch = screen.queryByRole("button", { name: "LAUNCH" });
        if (!relaunch) {
          break;
        }
        fireEvent.click(relaunch);
      }
      timestamp += 50;
      act(() => raf.runNextFrame(timestamp));
      movePointer(playfield, lastBallX() + Math.sin(frames / 3) * 32, 14);
      frames += 1;
    }

    expect(frames).toBeLessThan(2400);
    expect(screen.getByText("ROUTE RESTORED")).toBeTruthy();
    expect(screen.getByText("SCORE 404")).toBeTruthy();
    expect(raf.frames.size).toBe(0);
    expect(btn("PLAY AGAIN")).toBeTruthy();
  });
});
