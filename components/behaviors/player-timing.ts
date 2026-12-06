import { RunAborted } from "@/lib/behaviors/run";

/** Waits `ms`, or rejects with `RunAborted` as soon as the run stops. */
export function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new RunAborted());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new RunAborted());
      },
      { once: true }
    );
  });
}

/**
 * Holds the run while it's paused: resolves when `park`'s `resume` is called,
 * or rejects with `RunAborted` when the run stops.
 */
export function holdWhilePaused(
  paused: boolean,
  signal: AbortSignal,
  park: (resume: () => void) => void
) {
  if (!paused) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new RunAborted());
      return;
    }
    park(resolve);
    signal.addEventListener("abort", () => reject(new RunAborted()), {
      once: true,
    });
  });
}
