import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlayerApi } from "@/components/behaviors/behavior-player";
import { holdWhilePaused, wait } from "@/components/behaviors/player-timing";
import { RunAborted } from "@/lib/behaviors/run";
import type { BehaviorSpec, SpecResult } from "@/lib/behaviors/types";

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

/** A runBehaviors that runs until its signal aborts. */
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
  const player = () => {
    if (!api) {
      throw new Error("The player isn't ready");
    }
    return api;
  };
  const state = () =>
    document
      .querySelector("[data-behavior-player]")
      ?.getAttribute("data-state");
  return { player, state };
}

beforeEach(() => {
  let id = 0;
  mocks.begin.mockImplementation(() => {
    id += 1;
    return id;
  });
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("player timing", () => {
  it("wait rejects at once on a run that already stopped", async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    controller.abort();
    const settled = vi.fn();
    wait(1600, controller.signal).then(
      () => settled("resolved"),
      (error) => settled(error)
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toHaveBeenCalledWith(expect.any(RunAborted));
  });

  it("holdWhilePaused rejects at once on a run that already stopped", async () => {
    const controller = new AbortController();
    controller.abort();
    const settled = vi.fn();
    holdWhilePaused(true, controller.signal, () => undefined).then(
      () => settled("resolved"),
      (error) => settled(error)
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(settled).toHaveBeenCalledWith(expect.any(RunAborted));
  });
});

describe("BehaviorPlayer runs", () => {
  it("a run replaced while it prepares never starts", async () => {
    const remounts = [deferred(), deferred()];
    let call = 0;
    const remount = () => {
      const next = remounts[call];
      call += 1;
      return next.promise;
    };
    mocks.runBehaviors.mockImplementation(runUntilAborted);
    const { player } = mountPlayer(remount);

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
      await new Promise((done) => setTimeout(done, 0));
    });
    expect(mocks.begin).toHaveBeenCalledTimes(1);
    expect(mocks.runBehaviors).toHaveBeenCalledTimes(1);

    await act(async () => {
      remounts[0].resolve();
      await new Promise((done) => setTimeout(done, 0));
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

    let run: Promise<SpecResult> | undefined;
    act(() => {
      run = player().play({ visual: false });
    });
    const settled = run?.catch((error: unknown) => error);
    // Let the run reach its closing pause (900 ms at 1×).
    await act(async () => {
      await new Promise((done) => setTimeout(done, 50));
    });
    expect(mocks.runBehaviors).toHaveBeenCalledTimes(1);

    act(() => {
      screen.getByRole("button", { name: "Close the behavior player" }).click();
    });
    let error: unknown;
    await act(async () => {
      error = await settled;
    });
    expect(error).toBeInstanceOf(RunAborted);
    expect(state()).toBe("stopped");
  });

  it("a Replay during the pause after a run keeps the new run on screen", async () => {
    mocks.runBehaviors.mockResolvedValueOnce(result);
    const pending = deferred();
    let call = 0;
    const remount = () => {
      call += 1;
      return call === 1 ? Promise.resolve() : pending.promise;
    };
    const { player, state } = mountPlayer(remount);

    let run: Promise<SpecResult> | undefined;
    act(() => {
      run = player().play({ visual: false });
    });
    const settled = run?.catch((error: unknown) => error);
    await act(async () => {
      await new Promise((done) => setTimeout(done, 50));
    });

    act(() => {
      player()
        .play({ visual: false })
        .catch(() => undefined);
    });
    let error: unknown;
    await act(async () => {
      error = await settled;
    });
    expect(error).toBeInstanceOf(RunAborted);
    expect(state()).toBe("running");
  });
});
