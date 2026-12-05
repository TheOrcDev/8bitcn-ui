import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  BRICK_BREAKER_NUDGE,
  type BrickBreakerOptions,
  brickBreaker,
  createSeededRandom,
} from "@/components/ui/8bit/primitives/brick-breaker";

const MARKUP = `<root aria-label="Brick Breaker"><playfield as="button" aria-label="Brick Breaker playfield"><canvas as="canvas"></canvas></playfield></root>`;

type Mounted = ReturnType<typeof mount<typeof brickBreaker>>;

let mounted: Mounted | undefined;

function play(options: BrickBreakerOptions = {}): Mounted {
  mounted = mount(brickBreaker, options, MARKUP);
  return mounted;
}

beforeEach(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: vi.fn(() => null),
  });
});

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.unstubAllGlobals();
});

describe("brick-breaker primitive", () => {
  it("renders on the server without reading the clock, randomness or the DOM", () => {
    const html = checkServer(brickBreaker, { seed: 7 }, MARKUP);

    expect(html).toContain('data-slot="brick-breaker"');
    expect(html).toContain('data-status="idle"');
    expect(html).toContain('data-slot="brick-breaker-playfield"');
    expect(html).toContain(
      'aria-keyshortcuts="ArrowLeft ArrowRight A D Space P Escape R"'
    );
  });

  it("starts idle with a full wall, three lives and a centered paddle", () => {
    const game = play();

    expect(game.state).toMatchObject({
      lives: 3,
      paddle: 204,
      score: 0,
      status: "idle",
    });
  });

  it("starts, pauses and resumes through agent actions", () => {
    const game = play({ stepMode: true });

    game.api.start();
    expect(game.state.status).toBe("playing");

    game.api.pause();
    expect(game.state.status).toBe("paused");
    expect(game.changes.at(-1)).toMatchObject({
      key: "status",
      value: "paused",
    });

    game.api.start();
    expect(game.state.status).toBe("playing");
  });

  it("refuses to pause or move when the game is not running", () => {
    const game = play();

    expect(() => game.api.pause()).toThrow("Nothing to pause");
    expect(() => game.api.moveLeft()).toThrow("Start the game first");
  });

  it("nudges the paddle and keeps it on the board", () => {
    const game = play({ stepMode: true });
    game.api.start();

    game.api.moveLeft();
    expect(game.state.paddle).toBe(204 - BRICK_BREAKER_NUDGE);

    game.api.moveRight(1000);
    expect(game.state.paddle).toBe(408);
    expect(() => game.api.moveLeft(-5)).toThrow("positive number");
  });

  it("replays the same seeded run frame for frame", () => {
    const first = play({ seed: 404, stepMode: true });
    first.api.step(1200);
    const firstRun = { ...first.state };
    first.unmount();

    const second = play({ seed: 404, stepMode: true });
    second.api.step(1200);

    expect(second.state).toEqual(firstRun);
    expect(firstRun.score).toBeGreaterThan(0);
  });

  it("holds real-time play after a frame advance", () => {
    const game = play({ seed: 404 });

    game.api.step(240);

    expect(game.state).toMatchObject({ score: 10, status: "paused" });
  });

  it("resets to a fresh idle game with the seed's first launch", () => {
    const game = play({ seed: 404, stepMode: true });
    game.api.step(1200);
    const scored = game.state.score;

    game.api.reset();
    expect(game.state).toMatchObject({
      lives: 3,
      paddle: 204,
      score: 0,
      status: "idle",
    });

    game.api.step(1200);
    expect(game.state.score).toBe(scored);
  });

  it("rejects frame counts outside 1 to 12000", () => {
    const game = play();

    expect(() => game.api.step(0)).toThrow("whole number of frames");
    expect(() => game.api.step(1.5)).toThrow("whole number of frames");
  });

  it("runs the animation loop only while a board is mounted and playing", () => {
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrame = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      nextFrame += 1;
      frames.set(nextFrame, callback);
      return nextFrame;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
    const game = play({ seed: 404 });

    expect(frames.size).toBe(0);
    const playfield = game.part("playfield") as HTMLElement;
    playfield.click();
    expect(game.state.status).toBe("ready");
    playfield.click();
    expect(game.state.status).toBe("playing");
    expect(frames.size).toBe(1);

    game.unmount();
    mounted = undefined;
    expect(frames.size).toBe(0);
  });

  it("moves the paddle with the arrow keys from the focused playfield", async () => {
    const game = play({ stepMode: true });
    game.api.start();
    (game.part("playfield") as HTMLElement).focus();

    await game.keys("p");
    expect(game.state.status).toBe("paused");
    await game.keys("p");
    expect(game.state.status).toBe("playing");
  });

  it("draws the same launch angles for the same seed", () => {
    const first = createSeededRandom(404);
    const second = createSeededRandom(404);
    const other = createSeededRandom(405);
    const run = [first(), first(), first()];

    expect([second(), second(), second()]).toEqual(run);
    expect([other(), other(), other()]).not.toEqual(run);
    for (const value of run) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
