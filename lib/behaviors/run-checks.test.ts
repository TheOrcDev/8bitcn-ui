import { afterEach, describe, expect, it, vi } from "vitest";

import { BehaviorSpecError, defineBehaviors } from "@/lib/behaviors/define";
import {
  checkExpectation,
  locateInPreview,
  runBehaviors,
} from "@/lib/behaviors/run";
import type {
  Agent,
  AgentComponent,
  AgentStep,
  Behavior,
  BehaviorSpec,
} from "@/lib/behaviors/types";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

/** Two previews, each with a slider; only the second has a "Confirm" dialog. */
function twoPreviews() {
  document.body.innerHTML = `
    <div data-behavior-preview="dialog"><section id="p1">
      <input id="vol" aria-label="Volume" />
      <input id="bri" aria-label="Brightness" />
    </section></div>
    <div data-behavior-preview="dialog"><section id="p2">
      <div id="confirm" role="dialog" aria-label="Confirm"></div>
    </section></div>
    <div id="toasts"><div id="toast" role="status" aria-label="Saved"></div></div>
  `;
  const elements: Record<string, HTMLElement | null> = {
    c1: document.getElementById("vol"),
    c2: document.getElementById("bri"),
    c3: document.getElementById("confirm"),
    c4: document.getElementById("toast"),
  };
  const snapshot: AgentComponent[] = [
    { ref: "c1", component: "slider", label: "Volume", actions: ["setValue"] },
    {
      ref: "c2",
      component: "slider",
      label: "Brightness",
      actions: ["setValue"],
    },
    { ref: "c3", component: "dialog", label: "Confirm", actions: ["setOpen"] },
    { ref: "c4", component: "toast", label: "Saved", actions: ["pause"] },
  ];
  const elementOf = (ref: string) => elements[ref] ?? null;
  const first = document.getElementById("p1") as Element;
  return { elementOf, first, snapshot };
}

function fakeAgent(
  snapshot: AgentComponent[],
  refuse: (step: AgentStep) => string | undefined
) {
  return {
    snapshot: () => snapshot,
    subscribe: () => () => undefined,
    act: ({ steps: [step] }: { steps: AgentStep[] }) => {
      const message = refuse(step);
      return Promise.resolve(
        message
          ? { ok: false, error: { step: 0, message }, steps: [], values: {} }
          : { ok: true, steps: [{ step: 0, ref: step.ref }], values: {} }
      );
    },
  } as unknown as Agent;
}

function specOf(behavior: Behavior): BehaviorSpec {
  return defineBehaviors({ item: "dialog", behaviors: [behavior] });
}

describe("refused expectations", () => {
  it("fail when a different component refused the step", async () => {
    const { elementOf, first, snapshot } = twoPreviews();
    // Volume refuses; the behavior claims Brightness refused.
    const agent = fakeAgent(snapshot, (step) =>
      step.ref === "c1" ? "Volume (c1) is disabled" : undefined
    );
    const result = await runBehaviors({
      agent,
      elementOf,
      expectTimeoutMs: 0,
      preview: { first: true, root: first, title: "First" },
      spec: specOf({
        id: "refuse",
        title: "Refuse",
        intent: "Refused",
        steps: [{ ref: "Volume", action: "setValue", args: [200] }],
        expect: [{ ref: "Brightness", refused: "disabled" }],
      }),
    });
    expect(result.results[0].status).toBe("failed");
  });

  it("pass when the named component refused the step", async () => {
    const { elementOf, first, snapshot } = twoPreviews();
    const agent = fakeAgent(snapshot, (step) =>
      step.ref === "c1" ? "Volume (c1) is disabled" : undefined
    );
    const result = await runBehaviors({
      agent,
      elementOf,
      expectTimeoutMs: 0,
      preview: { first: true, root: first, title: "First" },
      spec: specOf({
        id: "refuse",
        title: "Refuse",
        intent: "Refused",
        steps: [{ ref: "Volume", action: "setValue", args: [200] }],
        expect: [{ ref: "Volume", refused: "disabled" }],
      }),
    });
    expect(result.results[0].status).toBe("passed");
  });
});

describe("locateInPreview", () => {
  it("never reaches into another preview", () => {
    const { elementOf, first, snapshot } = twoPreviews();
    expect(locateInPreview("Confirm", snapshot, elementOf, first)).toEqual([]);
  });

  it("still finds a lone component outside every preview (a toast region)", () => {
    const { elementOf, first, snapshot } = twoPreviews();
    const [found] = locateInPreview("Saved", snapshot, elementOf, first);
    expect(found?.entry.ref).toBe("c4");
  });

  it("keeps state and absent checks to this preview", () => {
    const { elementOf, first, snapshot } = twoPreviews();
    const context = { changes: [], elementOf, root: first, snapshot };
    expect(
      checkExpectation({ ref: "Confirm", state: { open: false } }, context).ok
    ).toBe(false);
    expect(checkExpectation({ ref: "Confirm", absent: true }, context).ok).toBe(
      true
    );
  });
});

describe("dom count", () => {
  it("a count below 1 never passes", () => {
    document.body.innerHTML = "<section id='r'><p>Present</p></section>";
    const root = document.getElementById("r") as Element;
    const context = {
      changes: [],
      elementOf: () => null,
      root,
      snapshot: [],
    };
    expect(
      checkExpectation({ dom: { selector: "p", count: 0 } }, context).ok
    ).toBe(false);
  });

  it("defineBehaviors rejects a count below 1, like the published schema", () => {
    expect(() =>
      defineBehaviors({
        item: "badge",
        behaviors: [
          {
            id: "render",
            title: "Render",
            intent: "Shows",
            steps: [],
            expect: [{ dom: { selector: "p", count: 0 } }],
          },
        ],
      })
    ).toThrow(BehaviorSpecError);
  });
});

describe("pattern checks", () => {
  it("fail when the named component isn't in the preview", async () => {
    const { elementOf, first, snapshot } = twoPreviews();
    const result = await runBehaviors({
      agent: fakeAgent(snapshot, () => undefined),
      elementOf,
      expectTimeoutMs: 0,
      includeCiOnly: true,
      preview: { first: true, root: first, title: "First" },
      spec: specOf({
        id: "pattern",
        title: "Pattern",
        intent: "ARIA holds",
        ciOnly: true,
        pattern: { name: "dialog", ref: "Missing dialog" },
        steps: [],
        expect: [],
      }),
    });
    expect(result.results[0].status).toBe("failed");
    expect(result.results[0].message).toContain("Missing dialog");
  });
});
