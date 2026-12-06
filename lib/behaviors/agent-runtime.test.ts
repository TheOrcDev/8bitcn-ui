// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  mountAgentBridge,
  type PublishedBehaviorSpec,
  type UserBehaviorsApi,
} from "@/components/ui/8bit/lib/agent-runtime";

interface MockGlobal {
  __8bitcn?: {
    agent?: {
      act: (input: {
        steps: unknown[];
      }) => Promise<{ ok: boolean; error?: { step: number; message: string } }>;
      snapshot: () => Record<string, unknown>[];
      subscribe: (cb: (change: Record<string, unknown>) => void) => () => void;
    };
    behaviors?: UserBehaviorsApi;
    userBehaviors?: UserBehaviorsApi;
  };
}

const g = globalThis as unknown as MockGlobal;

describe("agent-runtime", () => {
  beforeEach(() => {
    g.__8bitcn = undefined;
    document.body.innerHTML = "";
  });

  afterEach(() => {
    vi.restoreAllMocks();
    g.__8bitcn = undefined;
  });

  it("mounts window.__8bitcn.agent and userBehaviors", () => {
    const unmount = mountAgentBridge({ webMcp: false });
    expect(g.__8bitcn?.agent).toBeDefined();
    expect(g.__8bitcn?.userBehaviors).toBeDefined();
    expect(g.__8bitcn?.behaviors).toBeDefined();
    unmount();
  });

  it("runs a behavior spec with state, refusal, and skip handling", async () => {
    const unmount = mountAgentBridge({ webMcp: false });
    const behaviors = g.__8bitcn?.userBehaviors;
    const agent = g.__8bitcn?.agent;
    expect(behaviors).toBeDefined();
    expect(agent).toBeDefined();

    let current = "normal";
    vi.spyOn(agent as NonNullable<typeof agent>, "snapshot").mockImplementation(
      () => [
        {
          ref: "c1",
          component: "difficulty-select",
          label: "Select Difficulty",
          value: current,
          actions: ["setValue"],
        },
      ]
    );
    vi.spyOn(agent as NonNullable<typeof agent>, "act").mockImplementation(
      ({ steps }) => {
        const step = steps[0] as { action: string; args?: unknown[] };
        if (step.action === "setValue") {
          const next = String(step.args?.[0] ?? "");
          if (next === "Nightmare") {
            return Promise.resolve({
              ok: false,
              error: { step: 0, message: 'No item "Nightmare"' },
            });
          }
          current = next.toLowerCase();
        }
        return Promise.resolve({ ok: true });
      }
    );

    const spec: PublishedBehaviorSpec = {
      item: "difficulty-select",
      behaviors: [
        {
          id: "pick-hard",
          title: "Choose Hard",
          inputs: { difficulty: { type: "string", default: "Hard" } },
          steps: [
            {
              ref: "Select Difficulty",
              action: "setValue",
              args: ["{{difficulty}}"],
            },
          ],
          expect: [
            { ref: "Select Difficulty", state: { value: "{{difficulty}}" } },
          ],
        },
        {
          id: "refuse-unknown",
          title: "Refuse Nightmare",
          steps: [
            {
              ref: "Select Difficulty",
              action: "setValue",
              args: ["Nightmare"],
            },
          ],
          expect: [{ ref: "Select Difficulty", refused: "No item" }],
        },
        {
          id: "confirm-only",
          title: "Needs confirmation",
          needsPerson: true,
          steps: [],
          expect: [],
        },
      ],
    };

    const result = await behaviors?.run("difficulty-select", { spec });
    expect(result?.passed).toBe(2);
    expect(result?.failed).toBe(0);
    expect(result?.skipped).toBe(1);
    expect(result?.results.map((r) => [r.id, r.status])).toEqual([
      ["pick-hard", "passed"],
      ["refuse-unknown", "passed"],
      ["confirm-only", "skipped"],
    ]);

    const single = await behaviors?.run("difficulty-select/pick-hard", {
      spec,
      inputs: { "pick-hard": { difficulty: "Easy" } },
    });
    expect(single?.passed).toBe(1);
    expect(single?.results).toHaveLength(1);
    expect(current).toBe("easy");

    unmount();
  });
});
