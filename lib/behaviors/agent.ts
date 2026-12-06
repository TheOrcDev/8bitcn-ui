import type { ElementOf } from "./match";
import type { Agent } from "./types";

export interface Bridge {
  agent: Agent;
  elementOf: ElementOf;
}

let bridge: Promise<Bridge> | undefined;
let loaded: Bridge | undefined;
const listeners = new Set<(created: Bridge) => void>();

/**
 * The one UI SDK agent bridge for the page, created on first use in the
 * browser: the first read of `window.__8bitcn.agent`, a ▶ Test click or a
 * WebMCP tool call. `createAgent` registers components already on the page
 * and every one created later, so creating it lazily is safe.
 */
export function getBridge(): Promise<Bridge> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("The agent bridge only runs in a browser"));
  }
  bridge ??= Promise.all([
    import("@ui-sdk/react/agent"),
    import("@ui-sdk/core/observe"),
  ]).then(
    ([{ createAgent }, { elementOf }]) => {
      loaded = { agent: createAgent(), elementOf };
      for (const listener of listeners) {
        listener(loaded);
      }
      return loaded;
    },
    (error: unknown) => {
      // A chunk that failed to load (a flaky network) can load next time.
      bridge = undefined;
      throw error;
    }
  );
  return bridge;
}

/** The bridge if something already loaded it, without loading it. */
export function loadedBridge(): Bridge | undefined {
  return loaded;
}

/**
 * Calls `listener` once the bridge exists (now, if it already does), however
 * it was loaded. Returns a function that stops listening.
 */
export function onBridge(listener: (created: Bridge) => void): () => void {
  if (loaded) {
    listener(loaded);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
