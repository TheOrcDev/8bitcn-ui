import { afterEach, describe, expect, it, vi } from "vitest";

import { BehaviorSpecError } from "@/lib/behaviors/define";
import {
  checkExpectation,
  locateInPreview,
  runBehaviors,
} from "@/lib/behaviors/run";
import type { AgentComponent } from "@/lib/behaviors/types";
import { byId, createFakeAgent, specOf } from "@/lib/test-fixtures/behaviors";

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
    c1: byId("vol"),
    c2: byId("bri"),
    c3: byId("confirm"),
    c4: byId("toast"),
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
  return {
    elementOf: (ref: string) => elements[ref] ?? null,
    first: byId("p1"),
    snapshot,
  };
}

describe("refused expectations", () => {
  it.each([
    [
      "fail when a different component refused the step",
      "Brightness",
      "failed",
    ],
    ["pass when the named component refused the step", "Volume", "passed"],
  ] as const)("%s", async (_name, expectedRef, expectedStatus) => {
    const { elementOf, first, snapshot } = twoPreviews();
    const agent = createFakeAgent(snapshot, (step) =>
      step.ref === "c1" ? "Volume (c1) is disabled" : undefined
    );
    const result = await runBehaviors({
      agent,
      elementOf,
      expectTimeoutMs: 0,
      preview: { first: true, root: first, title: "First" },
      spec: specOf("dialog", {
        id: "refuse",
        title: "Refuse",
        intent: "Refused",
        steps: [{ ref: "Volume", action: "setValue", args: [200] }],
        expect: [{ ref: expectedRef, refused: "disabled" }],
      }),
    });
    expect(result.results[0].status).toBe(expectedStatus);
  });
});

describe("locateInPreview", () => {
  it("never reaches into another preview", () => {
    const { elementOf, first, snapshot } = twoPreviews();
    expect(locateInPreview("Confirm", snapshot, elementOf, first)).toEqual([]);
  });

  it("still finds a lone component outside every preview (a toast region)", () => {
    const { elementOf, first, snapshot } = twoPreviews();
    expect(
      locateInPreview("Saved", snapshot, elementOf, first)[0]?.entry.ref
    ).toBe("c4");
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
    expect(
      checkExpectation(
        { dom: { selector: "p", count: 0 } },
        { changes: [], elementOf: () => null, root: byId("r"), snapshot: [] }
      ).ok
    ).toBe(false);
  });

  it("defineBehaviors rejects a count below 1, like the published schema", () => {
    expect(() =>
      specOf("badge", {
        id: "render",
        title: "Render",
        intent: "Shows",
        steps: [],
        expect: [{ dom: { selector: "p", count: 0 } }],
      })
    ).toThrow(BehaviorSpecError);
  });
});

describe("pattern checks", () => {
  it("fail when the named component isn't in the preview", async () => {
    const { elementOf, first, snapshot } = twoPreviews();
    const result = await runBehaviors({
      agent: createFakeAgent(snapshot),
      elementOf,
      expectTimeoutMs: 0,
      includeCiOnly: true,
      preview: { first: true, root: first, title: "First" },
      spec: specOf("dialog", {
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
