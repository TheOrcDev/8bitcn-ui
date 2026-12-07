import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlayerApi } from "@/components/behaviors/behavior-player";
import { holdWhilePaused, wait } from "@/components/behaviors/player-timing";
import { RunAborted } from "@/lib/behaviors/run";
import type { BehaviorSpec, SpecResult } from "@/lib/behaviors/types";
import { stubMatchMedia } from "@/lib/test-fixtures/dom";

const spec: BehaviorSpec = {
  item: "demo",
  behaviors: [
    {
      id: "one",
      title: "One",
      intent: "One",
      steps: [],
      expect: [{ dom: { text: "x" } }],
    },
  ],
};

const result: SpecResult = {
  item: "demo",
  preview: "demo",
  previewTitle: "Demo",
  passed: 1,
  failed: 0,
  skipped: 0,
  results: [],
};

const mocks = vi.hoisted(() => ({
  begin: vi.fn(),
  end: vi.fn(),
  runBehaviors: vi.fn(),
}));

vi.mock("@/behaviors", () => ({
  behaviorLoaders: { demo: () => Promise.resolve({ default: spec }) },
}));
vi.mock("@/lib/behaviors/agent", () => ({
  getBridge: () =>
    Promise.resolve({
      agent: { snapshot: () => [], subscribe: () => () => undefined },
      elementOf: () => null,
    }),
}));
vi.mock("@/components/behaviors/behavior-hook", () => ({
  isFirstPreview: () => true,
}));
vi.mock("@/components/behaviors/step-visuals", () => ({
  useStepVisuals: () => ({
    begin: mocks.begin,
    end: mocks.end,
    overlay: null,
    perform: () => Promise.resolve(),
    point: () => Promise.resolve(),
  }),
}));
vi.mock("@/lib/behaviors/run", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/behaviors/run")>()),
  runBehaviors: mocks.runBehaviors,
}));

const { BehaviorPlayer } = await import(
  "@/components/behaviors/behavior-player"
);

function deferred() {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const tick = (ms = 0) => new Promise((done) => setTimeout(done, ms));

function runUntilAborted({ signal }: { signal: AbortSignal }) {
  return new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(new RunAborted()), {
      once: true,
    });
  });
}

function mountPlayer(remount: () => Promise<void>) {
  let api: PlayerApi | null = null;
  const card = document.createElement("div");
  const stage = document.createElement("section");
  card.append(stage);
  document.body.append(card);
  render(
    <BehaviorPlayer
      autoplay={false}
      cardRef={{ current: card }}
      name="demo"
      onClose={() => undefined}
      onReady={(ready) => {
        api = ready;
      }}
      remount={remount}
      stageRef={{ current: stage }}
      title="Demo"
    />
  );
  return {
    player: () => {
      if (!api) {
        throw new Error("The player isn't ready");
      }
      return api;
    },
    state: () =>
      document
        .querySelector("[data-behavior-player]")
        ?.getAttribute("data-state"),
  };
}

async function startClosingPause(player: () => PlayerApi) {
  let run: Promise<SpecResult> | undefined;
  act(() => {
    run = player().play({ visual: false });
  });
  const settled = run?.catch((error: unknown) => error);
  await act(() => tick(50));
  return { settled };
}

async function expectAborted(settled: Promise<unknown> | undefined) {
  let error: unknown;
  await act(async () => {
    error = await settled;
  });
  expect(error).toBeInstanceOf(RunAborted);
}

beforeEach(() => {
  let id = 0;
  mocks.begin.mockImplementation(() => {
    id += 1;
    return id;
  });
  stubMatchMedia();
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.clearAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("player timing", () => {
  it.each([
    [
      "wait",
      async (signal: AbortSignal) => {
        vi.useFakeTimers();
        const settled = vi.fn();
        wait(1600, signal).then(
          () => settled("resolved"),
          (error) => settled(error)
        );
        await vi.advanceTimersByTimeAsync(0);
        return settled;
      },
    ],
    [
      "holdWhilePaused",
      async (signal: AbortSignal) => {
        const settled = vi.fn();
        holdWhilePaused(true, signal, () => undefined).then(
          () => settled("resolved"),
          (error) => settled(error)
        );
        await Promise.resolve();
        await Promise.resolve();
        return settled;
      },
    ],
  ])("%s rejects at once on a run that already stopped", async (_name, run) => {
    const controller = new AbortController();
    controller.abort();
    expect(await run(controller.signal)).toHaveBeenCalledWith(
      expect.any(RunAborted)
    );
  });
});

describe("BehaviorPlayer runs", () => {
  it("a run replaced while it prepares never starts", async () => {
    const remounts = [deferred(), deferred()];
    let call = 0;
    mocks.runBehaviors.mockImplementation(runUntilAborted);
    const { player } = mountPlayer(() => remounts[call++].promise);

    let first: Promise<SpecResult> | undefined;
    act(() => {
      first = player().play({ instant: true, visual: true });
    });
    const firstSettled = first?.catch((error: unknown) => error);
    act(() => {
      player()
        .play({ instant: true, visual: true })
        .catch(() => undefined);
    });

    await act(async () => {
      remounts[1].resolve();
      await tick();
    });
    expect(mocks.begin).toHaveBeenCalledTimes(1);
    expect(mocks.runBehaviors).toHaveBeenCalledTimes(1);

    await act(async () => {
      remounts[0].resolve();
      await tick();
    });
    // The first run's late prepare must not start visuals over the second
    // run's, nor run its behaviors.
    expect(mocks.begin).toHaveBeenCalledTimes(1);
    expect(mocks.end).not.toHaveBeenCalled();
    expect(mocks.runBehaviors).toHaveBeenCalledTimes(1);
    expect(await firstSettled).toBeInstanceOf(RunAborted);
  });

  it("stopping during the pause after a run shows Stopped, not done", async () => {
    mocks.runBehaviors.mockResolvedValue(result);
    const { player, state } = mountPlayer(() => Promise.resolve());
    const { settled } = await startClosingPause(player);
    expect(mocks.runBehaviors).toHaveBeenCalledTimes(1);

    act(() => {
      screen.getByRole("button", { name: "Close the behavior player" }).click();
    });
    await expectAborted(settled);
    expect(state()).toBe("stopped");
  });

  it("a Replay during the pause after a run keeps the new run on screen", async () => {
    mocks.runBehaviors.mockResolvedValueOnce(result);
    const pending = deferred();
    let call = 0;
    const { player, state } = mountPlayer(() => {
      call += 1;
      return call === 1 ? Promise.resolve() : pending.promise;
    });
    const { settled } = await startClosingPause(player);

    act(() => {
      player()
        .play({ visual: false })
        .catch(() => undefined);
    });
    await expectAborted(settled);
    expect(state()).toBe("running");
  });
});
