import { describe, expect, it } from "vitest";

import { BehaviorSpecError, defineBehaviors } from "@/lib/behaviors/define";
import {
  accessibleName,
  locate,
  namesMatch,
  queryDom,
  subsetMatch,
  substitute,
} from "@/lib/behaviors/match";
import { behaviorsFor, runBehaviors, scopeStep } from "@/lib/behaviors/run";
import type {
  Agent,
  AgentComponent,
  AgentStep,
  Behavior,
} from "@/lib/behaviors/types";

const base: Behavior = {
  id: "open",
  title: "Open",
  intent: "Open it",
  steps: [{ ref: "Open Dialog", action: "press" }],
  expect: [{ ref: "Edit profile", state: { open: true } }],
};

describe("defineBehaviors", () => {
  it("accepts a valid spec", () => {
    const spec = defineBehaviors({ item: "dialog", behaviors: [base] });
    expect(spec.item).toBe("dialog");
  });

  it("rejects duplicate ids, extra step keys and unknown placeholders", () => {
    expect(() =>
      defineBehaviors({ item: "dialog", behaviors: [base, base] })
    ).toThrow(BehaviorSpecError);
    expect(() =>
      defineBehaviors({
        item: "dialog",
        behaviors: [
          {
            ...base,
            steps: [
              { ref: "Name", action: "setValue", value: "x" } as AgentStep,
            ],
          },
        ],
      })
    ).toThrow("a step is { ref, action, args }");
    expect(() =>
      defineBehaviors({
        item: "dialog",
        behaviors: [
          {
            ...base,
            steps: [{ ref: "Name", action: "setValue", args: ["{{name}}"] }],
          },
        ],
      })
    ).toThrow('declares no input "name"');
  });
});

describe("match", () => {
  it("substitutes typed inputs", () => {
    expect(substitute(["{{level}}", "Vol {{level}}"], { level: 40 })).toEqual([
      40,
      "Vol 40",
    ]);
  });

  it("matches subsets and reports the first mismatch", () => {
    expect(subsetMatch({ open: true }, { open: true, value: "x" }).ok).toBe(
      true
    );
    expect(
      subsetMatch(
        { items: [{ label: "Dark" }] },
        { items: [{ label: "Light", value: "light" }] }
      )
    ).toEqual({ ok: false, path: "items[0].label" });
  });

  it("matches whole words like the bridge", () => {
    expect(namesMatch("Name", "Display name")).toBe(true);
    expect(namesMatch("Name", "Username")).toBe(false);
    expect(namesMatch("region", "Région")).toBe(true);
  });

  it("names form controls by their <label>", () => {
    document.body.innerHTML = `
      <label for="email">Email</label><input id="email" />
      <label>Agree <input id="agree" type="checkbox" /></label>
      <label for="named">Ignored</label><input id="named" aria-label="Search" />
    `;
    const byId = (id: string) => document.getElementById(id) as Element;
    expect(accessibleName(byId("email"))).toBe("Email");
    expect(accessibleName(byId("agree"))).toBe("Agree");
    expect(accessibleName(byId("named"))).toBe("Search");
  });
});

function fixture() {
  document.body.innerHTML = `
    <section id="a" aria-label="First"><input id="a1" aria-label="Theme" /></section>
    <section id="b" aria-label="Second"><input id="b1" aria-label="Theme" /><span data-slot="badge">Badge</span></section>
  `;
  const elements: Record<string, HTMLElement | null> = {
    c1: document.getElementById("a1"),
    c2: document.getElementById("b1"),
  };
  const snapshot: AgentComponent[] = [
    { ref: "c1", component: "select", label: "Theme", actions: ["setValue"] },
    { ref: "c2", component: "select", label: "Theme", actions: ["setValue"] },
  ];
  const elementOf = (ref: string) => elements[ref] ?? null;
  return { elementOf, snapshot };
}

describe("scoping", () => {
  it("resolves a label to the component inside the preview", () => {
    const { elementOf, snapshot } = fixture();
    const root = document.getElementById("b");
    expect(locate("Theme", snapshot, elementOf).length).toBe(2);
    const scoped = scopeStep(
      { ref: "Theme", action: "setValue", args: ["dark"] },
      snapshot,
      elementOf,
      root as Element
    );
    expect(scoped.step.ref).toBe("c2");
  });

  it("sends a press with an item to the menu, not its trigger", () => {
    document.body.innerHTML = `<button id="t">Columns</button><div id="m"></div>`;
    const elements: Record<string, HTMLElement | null> = {
      c1: document.getElementById("t"),
      c2: document.getElementById("m"),
    };
    const snapshot: AgentComponent[] = [
      { ref: "c1", component: "button", label: "Columns", actions: ["press"] },
      {
        ref: "c2",
        component: "menu",
        label: "Columns",
        actions: ["setOpen", "press"],
      },
    ];
    const elementOf = (ref: string) => elements[ref] ?? null;
    const withItem = scopeStep(
      { ref: "Columns", action: "press", args: ["status"] },
      snapshot,
      elementOf,
      document.body
    );
    expect(withItem.step.ref).toBe("c2");
    const bare = scopeStep(
      { ref: "Columns", action: "press" },
      snapshot,
      elementOf,
      document.body
    );
    expect(bare.error).toContain("names 2 components");
  });

  it("fails a label that names two components in the preview", () => {
    const { elementOf, snapshot } = fixture();
    const scoped = scopeStep(
      { ref: "Theme", action: "setValue", args: ["dark"] },
      snapshot,
      elementOf,
      document.body
    );
    expect(scoped.step.ref).toBe("Theme");
    expect(scoped.error).toBe(
      '"Theme" names 2 components that take setValue: c1 Theme, c2 Theme'
    );
  });

  it("queries the preview DOM for render checks", () => {
    fixture();
    const root = document.getElementById("b") as Element;
    expect(
      queryDom(root, { selector: "[data-slot='badge']", name: "Badge" })
    ).toHaveLength(1);
    expect(
      queryDom(document.getElementById("a") as Element, { text: "Badge" })
    ).toHaveLength(0);
  });
});

describe("runBehaviors", () => {
  it("runs steps, checks state and refusals with a fake bridge", async () => {
    const { elementOf, snapshot } = fixture();
    const root = document.getElementById("a") as Element;
    const state = { ...snapshot[0], value: "light" };
    const agent = {
      snapshot: () => [state, snapshot[1]],
      subscribe: () => () => undefined,
      act: ({ steps: [step] }: { steps: AgentStep[] }) => {
        const value = step.args?.[0];
        if (value === "Sepia") {
          return Promise.resolve({
            ok: false,
            error: { step: 0, message: 'No item "Sepia" in Theme (c1)' },
            steps: [],
            values: {},
            appeared: [],
          });
        }
        state.value = String(value);
        return Promise.resolve({
          ok: true,
          steps: [{ step: 0, ref: step.ref }],
          values: {},
          appeared: [],
        });
      },
    } as unknown as Agent;

    const spec = defineBehaviors({
      item: "select",
      behaviors: [
        {
          id: "choose",
          title: "Choose Dark",
          intent: "Pick a theme",
          steps: [{ ref: "Theme", action: "setValue", args: ["dark"] }],
          expect: [{ ref: "Theme", state: { value: "dark" } }],
        },
        {
          id: "refuse",
          title: "Unknown theme",
          intent: "Refused",
          steps: [{ ref: "Theme", action: "setValue", args: ["Sepia"] }],
          expect: [{ ref: "Theme", refused: 'No item "Sepia"' }],
        },
        {
          id: "person",
          title: "Needs a person",
          intent: "Skipped",
          needsPerson: true,
          steps: [{ ref: "Delete", action: "press" }],
          expect: [],
        },
        {
          id: "elsewhere",
          title: "Other preview",
          intent: "Not this one",
          previewTitle: "Second",
          steps: [],
          expect: [{ dom: { text: "Badge" } }],
        },
      ],
    });

    const preview = { first: true, root, title: "First" };
    expect(behaviorsFor(spec, preview, {}).map((b) => b.id)).toEqual([
      "choose",
      "refuse",
      "person",
    ]);

    const result = await runBehaviors({
      agent,
      elementOf,
      spec,
      preview,
      expectTimeoutMs: 0,
    });
    expect(result.results.map((r) => r.status)).toEqual([
      "passed",
      "passed",
      "skipped",
    ]);
    expect(result).toMatchObject({ passed: 2, failed: 0, skipped: 1 });
  });
});
