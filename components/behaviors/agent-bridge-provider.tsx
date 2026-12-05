"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import { installBehaviorsHook } from "@/components/behaviors/behavior-hook";
import { type Bridge, getBridge } from "@/lib/behaviors/agent";

const AgentBridgeContext = createContext<Bridge | null>(null);

/**
 * Creates the page's one UI SDK agent bridge (decision Q8: docs pages only,
 * WebMCP comes in Phase 4) and exposes it as `window.__8bitcn.agent`, next to
 * `window.__8bitcn.behaviors`. The bridge loads after the page is idle, so it
 * stays off the critical path; components work without it.
 */
export function AgentBridgeProvider({ children }: { children: ReactNode }) {
  const [bridge, setBridge] = useState<Bridge | null>(null);

  useEffect(() => {
    let cancelled = false;
    installBehaviorsHook();

    const start = () => {
      getBridge()
        .then((created) => {
          if (cancelled) {
            return;
          }
          window.__8bitcn ??= {};
          window.__8bitcn.agent = created.agent;
          setBridge(created);
        })
        .catch(() => {
          // The bridge is optional for the docs; the player reports its own errors.
        });
    };

    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 2000 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }
    const timer = setTimeout(start, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <AgentBridgeContext.Provider value={bridge}>
      {children}
    </AgentBridgeContext.Provider>
  );
}

/** The bridge once it has loaded, or `null`. */
export function useAgentBridge() {
  return useContext(AgentBridgeContext);
}
