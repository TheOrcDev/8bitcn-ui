"use client";

import { useEffect } from "react";

import { useAgentBridge } from "@/components/behaviors/agent-bridge-provider";
import {
  type BehaviorTool,
  behaviorTools,
  type ModelContext,
} from "@/lib/webmcp-behavior-tools";

function modelContext(): ModelContext | undefined {
  return (document as Document & { modelContext?: ModelContext }).modelContext;
}

function register(
  context: ModelContext,
  tool: BehaviorTool,
  signal: AbortSignal
) {
  context.registerTool(tool, { signal }).catch(() => {
    // The browser refused (no permission) or the page left: nothing to do.
  });
}

/**
 * WebMCP for docs pages: hands the page's UI SDK bridge (`snapshot`, `query`,
 * `act`) and the 8bitcn behaviors (`list_behaviors`, `get_behaviors`,
 * `run_behavior`) to the browser's own agent through
 * `document.modelContext.registerTool`. Does nothing in a browser without
 * WebMCP. Mount it inside `AgentBridgeProvider`; it renders nothing.
 */
export function WebMcpTools() {
  const bridge = useAgentBridge();

  useEffect(() => {
    const context = modelContext();
    if (!(bridge && context?.registerTool)) {
      return;
    }

    const controller = new AbortController();
    let unregisterBridge: (() => void) | undefined;
    let cancelled = false;

    import("@ui-sdk/react/agent")
      .then(({ registerTools }) => {
        if (cancelled) {
          return;
        }
        // The browser's agent isn't ours: let it do anything a docs preview
        // allows, but never answer for a person on a data-agent-confirm control.
        unregisterBridge = registerTools(bridge.agent, {
          allow: (step) => !step.confirm,
        });
      })
      .catch(() => {
        // Behaviors tools below still work without the bridge tools.
      });

    for (const tool of behaviorTools) {
      register(context, tool, controller.signal);
    }

    return () => {
      cancelled = true;
      controller.abort();
      unregisterBridge?.();
    };
  }, [bridge]);

  return null;
}
