import { agentTools } from "@ui-sdk/react/agent";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import schemas from "@/lib/behaviors/agent-tool-schemas.json";

// The bridge modules, counted: nothing may load them before first use.
const loads = { agent: 0 };
const realAgent = {
  act: vi.fn(() => Promise.resolve({ ok: true, steps: [] })),
  query: vi.fn(() => Promise.resolve([])),
  snapshot: vi.fn(() => [{ ref: "b1", component: "button", label: "Save" }]),
  subscribe: vi.fn(() => () => undefined),
  tools: [{ name: "act" }],
};

vi.mock("@ui-sdk/react/agent", async (importOriginal) => {
  const original = await importOriginal<typeof import("@ui-sdk/react/agent")>();
  return {
    ...original,
    createAgent: () => {
      loads.agent++;
      return realAgent;
    },
  };
});
vi.mock("@ui-sdk/core/observe", () => ({ elementOf: () => null }));

beforeEach(() => {
  vi.resetModules();
  loads.agent = 0;
  window.__8bitcn = undefined;
});

afterEach(() => {
  window.__8bitcn = undefined;
});

describe("agent-tool-schemas.json", () => {
  it("matches the installed UI SDK's agentTools", () => {
    expect(schemas).toEqual(JSON.parse(JSON.stringify(agentTools)));
  });
});

describe("window.__8bitcn.agent", () => {
  it("doesn't load the bridge until it's read", async () => {
    const { installAgentStub } = await import("@/lib/behaviors/agent-stub");
    installAgentStub();
    await Promise.resolve();
    expect(loads.agent).toBe(0);
    expect(Object.keys(window.__8bitcn ?? {})).toContain("agent");
  });

  it("forwards calls to the bridge and then becomes the real agent", async () => {
    const { installAgentStub } = await import("@/lib/behaviors/agent-stub");
    installAgentStub();
    const stub = window.__8bitcn?.agent;
    expect(stub).not.toBe(realAgent);

    const steps = [{ ref: "Save", action: "press" }];
    await stub?.act({ steps });
    expect(realAgent.act).toHaveBeenCalledWith({ steps }, undefined);
    expect(await stub?.snapshot()).toEqual(realAgent.snapshot());
    expect(loads.agent).toBe(1);

    expect(window.__8bitcn?.agent).toBe(realAgent);
  });

  it("subscribes once the bridge is there, and can stop first", async () => {
    const { installAgentStub } = await import("@/lib/behaviors/agent-stub");
    installAgentStub();
    const stop = window.__8bitcn?.agent?.subscribe(() => undefined);
    stop?.();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(realAgent.subscribe).not.toHaveBeenCalled();
  });

  it("can be replaced like a plain property", async () => {
    const { installAgentStub } = await import("@/lib/behaviors/agent-stub");
    installAgentStub();
    const replacement = { ...realAgent };
    if (window.__8bitcn) {
      window.__8bitcn.agent = replacement as never;
    }
    expect(window.__8bitcn?.agent).toBe(replacement);
    expect(loads.agent).toBe(0);
  });

  it("tells listeners when a ▶ Test run loads the bridge", async () => {
    const { getBridge, onBridge } = await import("@/lib/behaviors/agent");
    const listener = vi.fn();
    onBridge(listener);
    await getBridge();
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({ agent: realAgent })
    );
  });
});
