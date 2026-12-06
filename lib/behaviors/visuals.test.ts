import { afterEach, beforeEach, describe, expect, it } from "vitest";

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
    expect(
      mirrorRuleText(".active\\:translate-y-1:active { translate: 0 4px; }")
    ).toBe(`.active\\:translate-y-1[${PRESS_ATTR}] { translate: 0 4px; }`);
    expect(mirrorRuleText(".a { &:hover { color: red; } }")).toBe(
      `.a { &[${HOVER_ATTR}] { color: red; } }`
    );
    expect(mirrorRuleText(".f:focus-visible { outline: 0; }")).toBe(
      ".f[data-agent-focus] { outline: 0; }"
    );
    // Group variants keep their meaning: the ancestor carries the attribute.
    expect(
      mirrorRuleText(
        ".group-hover\\:x:is(:where(.group):hover *) { color: red; }"
      )
    ).toBe(
      `.group-hover\\:x:is(:where(.group)[${HOVER_ATTR}] *) { color: red; }`
    );
  });

  it("leaves rules without interaction states, escaped names and :focus-within alone", () => {
    expect(
      mirrorRuleText(".active\\:translate-y-1 { color: red; }")
    ).toBeNull();
    expect(mirrorRuleText(".x:focus-within { color: red; }")).toBeNull();
    expect(mirrorRuleText(".x[data-open] { color: red; }")).toBeNull();
  });
});

/** jsdom lays nothing out: give every element a box so it counts as visible. */
const realRect = Element.prototype.getBoundingClientRect;

function render(html: string) {
  document.body.innerHTML = `<section id="root">${html}</section>`;
  const root = document.getElementById("root");
  if (!root) {
    throw new Error("no root");
  }
  return root;
}

describe("planStep", () => {
  beforeEach(() => {
    Element.prototype.getBoundingClientRect = () =>
      ({
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: 80,
        bottom: 30,
        width: 80,
        height: 30,
      }) as DOMRect;
  });
  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    document.body.innerHTML = "";
  });

  it("presses a button", () => {
    const root = render("<button>Save</button>");
    const button = root.querySelector("button");
    expect(planStep({ ref: "c1", action: "press" }, button, root)).toEqual([
      { kind: "press", element: button },
    ]);
  });

  it("presses the control a <label for> names (switch, checkbox)", () => {
    const root = render(
      '<label for="s">Airplane</label><button id="s" role="switch"></button>'
    );
    const label = root.querySelector("label");
    expect(
      planStep({ ref: "c1", action: "setChecked", args: [true] }, label, root)
    ).toEqual([{ kind: "press", element: root.querySelector("#s") }]);
  });

  it("focuses a text field for setValue and clear", () => {
    const root = render('<input aria-label="Name" />');
    const input = root.querySelector("input");
    for (const action of ["setValue", "clear"]) {
      expect(
        planStep({ ref: "c1", action, args: ["Hi"] }, input, root)
      ).toEqual([{ kind: "focus", element: input }]);
    }
  });

  it("presses the named tab, not a field in a panel", () => {
    const root = render(
      '<div id="tabs"><div role="tablist"><button role="tab">Account</button><button role="tab">Password</button></div><div role="tabpanel"><input /></div></div>'
    );
    const tabs = root.querySelector("#tabs");
    expect(
      planStep(
        { ref: "c1", action: "setValue", args: ["Password"] },
        tabs,
        root
      )
    ).toEqual([
      { kind: "press", element: root.querySelectorAll("[role=tab]")[1] },
    ]);
  });

  it("only points when the named option doesn't exist", () => {
    const root = render(
      '<div id="tabs"><button role="tab">Account</button></div>'
    );
    const tabs = root.querySelector("#tabs");
    expect(
      planStep(
        { ref: "c1", action: "setValue", args: ["Inventory"] },
        tabs,
        root
      )
    ).toEqual([{ kind: "point", element: root.querySelector("[role=tab]") }]);
  });

  it("presses a closed select's trigger, and an open select's option", () => {
    const root = render(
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

  it("closes an open popup with its Close button", () => {
    const root = render(
      '<button aria-haspopup="dialog" aria-expanded="true" aria-controls="d">Open</button><div role="dialog" id="d"><button>Close</button></div>'
    );
    const trigger = root.querySelector("[aria-haspopup]");
    expect(
      planStep({ ref: "c1", action: "setOpen", args: [false] }, trigger, root)
    ).toEqual([{ kind: "press", element: root.querySelector("#d button") }]);
  });

  it("has nothing to show when the step's element isn't on the page", () => {
    const root = render("");
    expect(planStep({ ref: "Save", action: "press" }, null, root)).toEqual([]);
  });
});

describe("holdAttr", () => {
  it("marks the element and its ancestors inside the preview, then clears", () => {
    const root = render('<div id="wrap"><button id="b">Go</button></div>');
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
