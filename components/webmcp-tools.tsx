"use client";

import { useEffect } from "react";

import {
  type BehaviorTool,
  behaviorTools,
  type ModelContext,
} from "@/lib/webmcp-behavior-tools";
import { bridgeTools } from "@/lib/webmcp-bridge-tools";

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
 * WebMCP for docs pages: hands UI SDK's bridge tools (`snapshot`, `query`,
 * `act`) and the 8bitcn behaviors (`list_behaviors`, `get_behaviors`,
 * `run_behavior`) to the browser's own agent through
 * `document.modelContext.registerTool`. The bridge itself loads on the first
 * call of a bridge tool (lib/webmcp-bridge-tools.ts). Does nothing in a
 * browser without WebMCP. Renders nothing.
 */
export function WebMcpTools() {
  useEffect(() => {
    const context = modelContext();
    if (!context?.registerTool) {
      return;
    }

    const controller = new AbortController();
    for (const tool of [...bridgeTools, ...behaviorTools]) {
      register(context, tool, controller.signal);
    }
    return () => controller.abort();
  }, []);

  return null;
}
