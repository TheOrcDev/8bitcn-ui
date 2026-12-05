import type { ElementOf } from "./match";
import type { Agent } from "./types";

export interface Bridge {
  agent: Agent;
  elementOf: ElementOf;
}

let bridge: Promise<Bridge> | undefined;

/**
 * The one UI SDK agent bridge for the page, created on first use in the
 * browser. `createAgent` registers components already on the page and every
 * one created later, so creating it lazily is safe.
 */
export function getBridge(): Promise<Bridge> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("The agent bridge only runs in a browser"));
  }
  bridge ??= Promise.all([
    import("@ui-sdk/react/agent"),
    import("@ui-sdk/core/observe"),
  ]).then(([{ createAgent }, { elementOf }]) => ({
    agent: createAgent(),
    elementOf,
  }));
  return bridge;
}
