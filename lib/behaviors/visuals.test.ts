import { describe, expect, it } from "vitest";

import type { AgentStep } from "@/lib/behaviors/types";
import { renderPreview } from "@/lib/test-fixtures/behaviors";
import { installDataBoxRects } from "@/lib/test-fixtures/dom";

import {
  clearVisualAttrs,
  HOVER_ATTR,
  holdAttr,
  mirrorRuleText,
  PRESS_ATTR,
  planStep,
} from "./visuals";

describe("mirrorRuleText", () => {
  it("copies :active, :hover and :focus-visible onto the player's attributes", () => {
    for (const [input, expected] of [
      [
        ".active\\:translate-y-1:active { translate: 0 4px; }",
        `.active\\:translate-y-1[${PRESS_ATTR}] { translate: 0 4px; }`,
      ],
      [
        ".a { &:hover { color: red; } }",
        `.a { &[${HOVER_ATTR}] { color: red; } }`,
      ],
      [
        ".f:focus-visible { outline: 0; }",
        ".f[data-agent-focus] { outline: 0; }",
      ],
      [
        ".group-hover\\:x:is(:where(.group):hover *) { color: red; }",
        `.group-hover\\:x:is(:where(.group)[${HOVER_ATTR}] *) { color: red; }`,
      ],
    ] as const) {
      expect(mirrorRuleText(input)).toBe(expected);
    }
  });

  it("leaves rules without interaction states, escaped names and :focus-within alone", () => {
    for (const rule of [
      ".active\\:translate-y-1 { color: red; }",
      ".x:focus-within { color: red; }",
      ".x[data-open] { color: red; }",
    ]) {
      expect(mirrorRuleText(rule)).toBeNull();
    }
  });
});

describe("planStep", () => {
  installDataBoxRects("0,0,80,30");

  it.each<[string, string, string, AgentStep, string, string, number?]>([
    [
      "presses a button",
      "<button>Save</button>",
      "button",
      { ref: "c1", action: "press" },
      "press",
      "button",
    ],
    [
      "presses the control a <label for> names (switch, checkbox)",
      '<label for="s">Airplane</label><button id="s" role="switch"></button>',
      "label",
      { ref: "c1", action: "setChecked", args: [true] },
      "press",
      "#s",
    ],
    [
      "presses the named tab, not a field in a panel",
      '<div id="tabs"><div role="tablist"><button role="tab">Account</button><button role="tab">Password</button></div><div role="tabpanel"><input /></div></div>',
      "#tabs",
      { ref: "c1", action: "setValue", args: ["Password"] },
      "press",
      "[role=tab]",
      1,
    ],
    [
      "only points when the named option doesn't exist",
      '<div id="tabs"><button role="tab">Account</button></div>',
      "#tabs",
      { ref: "c1", action: "setValue", args: ["Inventory"] },
      "point",
      "[role=tab]",
    ],
    [
      "closes an open popup with its Close button",
      '<button aria-haspopup="dialog" aria-expanded="true" aria-controls="d">Open</button><div role="dialog" id="d"><button>Close</button></div>',
      "[aria-haspopup]",
      { ref: "c1", action: "setOpen", args: [false] },
      "press",
      "#d button",
    ],
  ])("%s", (_title, html, targetSel, step, kind, expectedSel, index = 0) => {
    const root = renderPreview(html);
    expect(planStep(step, root.querySelector(targetSel), root)).toEqual([
      { kind, element: root.querySelectorAll(expectedSel)[index] },
    ]);
  });

  it("focuses a text field for setValue and clear", () => {
    const root = renderPreview('<input aria-label="Name" />');
    const input = root.querySelector("input");
    for (const action of ["setValue", "clear"]) {
      expect(
        planStep({ ref: "c1", action, args: ["Hi"] }, input, root)
      ).toEqual([{ kind: "focus", element: input }]);
    }
  });

  it("presses a closed select's trigger, and an open select's option", () => {
    const root = renderPreview(
      '<button role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="list">Theme</button><div popover="manual"><div role="listbox" id="list"><div role="option">Light</div><div role="option">Dark</div></div></div>'
    );
    const trigger = root.querySelector("[role=combobox]");
    const step = { ref: "c1", action: "setValue", args: ["Dark"] };
    expect(planStep(step, trigger, root)).toEqual([
      { kind: "press", element: trigger },
    ]);
    trigger?.setAttribute("aria-expanded", "true");
    expect(planStep(step, trigger, root)).toEqual([
      { kind: "press", element: root.querySelectorAll("[role=option]")[1] },
    ]);
  });

  it("has nothing to show when the step's element isn't on the page", () => {
    expect(
      planStep({ ref: "Save", action: "press" }, null, renderPreview(""))
    ).toEqual([]);
  });
});

describe("holdAttr", () => {
  it("marks the element and its ancestors inside the preview, then clears", () => {
    const root = renderPreview(
      '<div id="wrap"><button id="b">Go</button></div>'
    );
    const button = root.querySelector("#b") as Element;
    const release = holdAttr(button, PRESS_ATTR, root);
    expect(button.hasAttribute(PRESS_ATTR)).toBe(true);
    expect(root.querySelector("#wrap")?.hasAttribute(PRESS_ATTR)).toBe(true);
    expect(root.hasAttribute(PRESS_ATTR)).toBe(false);
    release();
    expect(root.querySelectorAll(`[${PRESS_ATTR}]`)).toHaveLength(0);

    holdAttr(button, HOVER_ATTR, root);
    clearVisualAttrs(document);
    expect(document.querySelectorAll(`[${HOVER_ATTR}]`)).toHaveLength(0);
  });
});
