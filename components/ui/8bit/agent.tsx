"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

export interface AgentBridgeOptions {
  /** Base URL for published behaviors JSON. Defaults to https://8bitcn.com. */
  behaviorsBaseUrl?: string;
  /** Installed 8bitcn item names to include when listing behaviors. */
  items?: string[];
  /** Register WebMCP tools when the browser supports them. Defaults to true. */
  webMcp?: boolean;
}

export interface AgentBridgeProps extends AgentBridgeOptions {
  children?: ReactNode;
}

/**
 * Mounts the UI SDK agent bridge and 8bitcn behavior runner in development.
 * In production builds, this hook is a no-op and the runtime chunk is
 * completely eliminated from the bundle. To opt in for production, call
 * `mountAgentBridge()` from `@/components/ui/8bit/lib/agent-runtime`.
 */
export function useAgentBridge(options?: AgentBridgeOptions) {
  const behaviorsBaseUrl = options?.behaviorsBaseUrl;
  const itemsKey = options?.items?.join(",") ?? "";
  const webMcp = options?.webMcp;

  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      let cancelled = false;
      let cleanup: (() => void) | undefined;

      import("./lib/agent-runtime")
        .then(({ mountAgentBridge }) => {
          if (cancelled) {
            return;
          }
          cleanup = mountAgentBridge({
            behaviorsBaseUrl,
            items: itemsKey ? itemsKey.split(",") : undefined,
            webMcp,
          });
        })
        .catch(() => {
          // The bridge is dev-only and optional; never break the host app.
        });

      return () => {
        cancelled = true;
        cleanup?.();
      };
    }
  }, [behaviorsBaseUrl, itemsKey, webMcp]);
}

/**
 * Dev-only provider that attaches `window.__8bitcn.agent` and
 * `window.__8bitcn.behaviors` so coding agents can inspect and test 8bitcn
 * components without Playwright scripts or screenshots.
 */
export function AgentBridge({
  children,
  behaviorsBaseUrl,
  items,
  webMcp,
}: AgentBridgeProps) {
  useAgentBridge({ behaviorsBaseUrl, items, webMcp });
  return children ?? null;
}
