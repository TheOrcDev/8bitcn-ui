import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ModelContext } from "@/lib/webmcp-behavior-tools";

const loads = { agent: 0 };
const allowSeen: unknown[] = [];
const agent = { snapshot: () => [{ ref: "b1", label: "Save" }] };

// registerTools registers on document.modelContext; the fake one answers
// snapshot from the agent and refuses act on a confirm step, like UI SDK's.
vi.mock("@ui-sdk/react/agent", () => ({
  createAgent: () => {
    loads.agent++;
    return agent;
  },
  registerTools: (
    created: typeof agent,
    { allow }: { allow: (step: { confirm?: boolean }) => boolean }
  ) => {
    const context = (document as Document & { modelContext?: ModelContext })
      .modelContext;
    for (const name of ["act", "query", "snapshot"]) {
      context?.registerTool({
        name,
        description: name,
        inputSchema: {},
        annotations: {},
        execute: (input) => {
          if (name === "snapshot") {
            return Promise.resolve(created.snapshot());
          }
          const step = { confirm: input.confirm === true };
          allowSeen.push(step);
          return Promise.resolve(
            allow(step) ? { ok: true } : { ok: false, refused: true }
          );
        },
      });
    }
    return () => undefined;
  },
}));
vi.mock("@ui-sdk/core/observe", () => ({ elementOf: () => null }));

beforeEach(() => {
  vi.resetModules();
  loads.agent = 0;
  allowSeen.length = 0;
});

describe("bridge WebMCP tools", () => {
  it("are snapshot, query and act with UI SDK's hints, before any load", async () => {
    const { bridgeTools } = await import("@/lib/webmcp-bridge-tools");
    expect(bridgeTools.map((tool) => tool.name)).toEqual([
      "act",
      "query",
      "snapshot",
    ]);
    expect(
      bridgeTools.find((tool) => tool.name === "snapshot")?.annotations
    ).toEqual({
      readOnlyHint: true,
      untrustedContentHint: true,
      consequentialHint: false,
    });
    expect(loads.agent).toBe(0);
  });

  it("load the bridge on the first call and answer through UI SDK's tool", async () => {
    const page = document as Document & { modelContext?: ModelContext };
    const registerTool = vi.fn(() => Promise.resolve());
    Object.defineProperty(page, "modelContext", {
      configurable: true,
      value: { registerTool },
    });
    const { bridgeTools } = await import("@/lib/webmcp-bridge-tools");
    const snapshot = bridgeTools.find((tool) => tool.name === "snapshot");
    expect(await snapshot?.execute({})).toEqual(agent.snapshot());
    expect(loads.agent).toBe(1);
    // UI SDK's tools were collected, not registered a second time.
    expect(registerTool).not.toHaveBeenCalled();
    expect(page.modelContext?.registerTool).toBe(registerTool);
    Reflect.deleteProperty(page, "modelContext");
  });

  it("keep the confirm check: act on a data-agent-confirm control is refused", async () => {
    const { bridgeTools } = await import("@/lib/webmcp-bridge-tools");
    const act = bridgeTools.find((tool) => tool.name === "act");
    expect(await act?.execute({ confirm: true })).toEqual({
      ok: false,
      refused: true,
    });
    expect(await act?.execute({})).toEqual({ ok: true });
    expect(loads.agent).toBe(1);
  });
});
