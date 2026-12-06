import { getBridge, loadedBridge } from "./agent";
import type { Agent } from "./types";

/**
 * What `window.__8bitcn.agent` is before the bridge has loaded: the same
 * methods, each loading the bridge and forwarding the call. `act` and `query`
 * return promises either way; `snapshot()` and `tools` return promises here
 * and plain values once the real agent has taken over, so `await` them.
 */
export interface LazyAgent {
  act: (...args: Parameters<Agent["act"]>) => ReturnType<Agent["act"]>;
  query: (...args: Parameters<Agent["query"]>) => ReturnType<Agent["query"]>;
  snapshot: () => Promise<ReturnType<Agent["snapshot"]>>;
  subscribe: Agent["subscribe"];
  readonly tools: Promise<Agent["tools"]>;
}

const realAgent = () => getBridge().then((bridge) => bridge.agent);

function createLazyAgent(): LazyAgent {
  return {
    act: (input, options) => realAgent().then((a) => a.act(input, options)),
    query: (input) => realAgent().then((a) => a.query(input)),
    snapshot: () => realAgent().then((a) => a.snapshot()),
    subscribe: (listener) => {
      let stop: (() => void) | undefined;
      let stopped = false;
      realAgent()
        .then((a) => {
          if (!stopped) {
            stop = a.subscribe(listener);
          }
        })
        .catch(() => {
          // No bridge, no changes to report.
        });
      return () => {
        stopped = true;
        stop?.();
      };
    },
    get tools() {
      return realAgent().then((a) => a.tools);
    },
  };
}

/**
 * Defines `window.__8bitcn.agent` without loading the bridge (about 50 KB).
 * The first read starts loading it and, until it's there, returns a stub that
 * forwards every call; after that it returns the real agent. Assigning the
 * property replaces it, as a plain property would.
 */
export function installAgentStub() {
  window.__8bitcn ??= {};
  const host = window.__8bitcn;
  if (Object.getOwnPropertyDescriptor(host, "agent")) {
    return;
  }
  let lazy: LazyAgent | undefined;
  Object.defineProperty(host, "agent", {
    configurable: true,
    enumerable: true,
    get() {
      const bridge = loadedBridge();
      if (bridge) {
        return bridge.agent;
      }
      getBridge().catch(() => {
        // The stub's calls reject with the reason; nothing to do here.
      });
      lazy ??= createLazyAgent();
      return lazy;
    },
    set(value: Agent | LazyAgent | undefined) {
      Object.defineProperty(host, "agent", {
        configurable: true,
        enumerable: true,
        writable: true,
        value,
      });
    },
  });
}
