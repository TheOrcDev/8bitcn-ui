"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";

import { installBehaviorsHook } from "@/components/behaviors/behavior-hook";
import { type Bridge, onBridge } from "@/lib/behaviors/agent";
import { installAgentStub } from "@/lib/behaviors/agent-stub";

const AgentBridgeContext = createContext<Bridge | null>(null);

/**
 * The page's one UI SDK agent bridge (decision Q8: docs pages only), exposed
 * as `window.__8bitcn.agent` next to `window.__8bitcn.behaviors`. It loads on
 * first use (decision Q22), not with the page: the first read of
 * `window.__8bitcn.agent`, a ▶ Test click or a WebMCP tool call. Until then
 * `window.__8bitcn.agent` is a stub that loads it and forwards each call.
 * Components work without it.
 */
export function AgentBridgeProvider({ children }: { children: ReactNode }) {
  const [bridge, setBridge] = useState<Bridge | null>(null);

  useEffect(() => {
    installBehaviorsHook();
    installAgentStub();
    return onBridge(setBridge);
  }, []);

  return (
    <AgentBridgeContext.Provider value={bridge}>
      {children}
    </AgentBridgeContext.Provider>
  );
}

/** The bridge once something has loaded it, or `null`. */
export function useAgentBridge() {
  return useContext(AgentBridgeContext);
}
