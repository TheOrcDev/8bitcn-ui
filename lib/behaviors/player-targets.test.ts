import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { defineBehaviors } from "@/lib/behaviors/define";
import {
  expectationElement,
  runBehaviors,
  type StepInfo,
  scopeStep,
} from "@/lib/behaviors/run";
import type {
  Agent,
  AgentComponent,
  AgentStep,
  Behavior,
} from "@/lib/behaviors/types";
import {
  controlOf,
  inViewport,
  isPointable,
  planStep,
} from "@/lib/behaviors/visuals";

/**
 * jsdom lays nothing out. Elements get a 40×40 box at (10, 10), unless they
 * say otherwise: `data-box="left,top,width,height"`.
 */
const realRect = Element.prototype.getBoundingClientRect;

beforeEach(() => {
  Element.prototype.getBoundingClientRect = function rect(this: Element) {
    const [left, top, width, height] = (
      this.closest("[data-box]")?.getAttribute("data-box") ?? "10,10,40,40"
    )
      .split(",")
      .map(Number);
    return {
      x: left,
      y: top,
      left,
      top,
      width,
      height,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    } as DOMRect;
  };
});

afterEach(() => {
  Element.prototype.getBoundingClientRect = realRect;
  document.body.innerHTML = "";
});

function render(html: string) {
  document.body.innerHTML = `<div data-behavior-preview="x"><section id="root" aria-label="Preview">${html}</section></div>`;
  return document.getElementById("root") as Element;
}

const byId = (id: string) => document.getElementById(id) as HTMLElement;

describe("typing out a value that gets refused", () => {
  it("leaves the field as the instant step would", async () => {
    const root = render('<input id="code" aria-label="Cheat code" />');
    const field = { value: "" };
    const snapshot = (): AgentComponent[] => [
      {
        ref: "c1",
        component: "input",
        label: "Cheat code",
        actions: ["setValue"],
        value: field.value,
      },
    ];
    const agent = {
      snapshot,
      subscribe: () => () => undefined,
      act: ({ steps: [step] }: { steps: AgentStep[] }) => {
        const value = String(step.args?.[0]);
        if (value.length > 8) {
          return Promise.resolve({
            ok: false,
            error: { step: 0, message: "Cheat code takes 8 characters" },
            steps: [],
            values: {},
          });
        }
        field.value = value;
        return Promise.resolve({ ok: true, steps: [], values: {} });
      },
    } as unknown as Agent;
    const spec = defineBehaviors({
      item: "input",
      behaviors: [
        {
          id: "max-length",
          title: "Too long",
          intent: "Refused",
          steps: [
            { ref: "Cheat code", action: "setValue", args: ["UPUPDOWNDOWN"] },
          ],
          expect: [
            { ref: "Cheat code", refused: "8 characters" },
            { ref: "Cheat code", state: { value: "" } },
          ],
        },
      ],
    });
    const result = await runBehaviors({
      agent,
      elementOf: (ref) => (ref === "c1" ? byId("code") : null),
      expectTimeoutMs: 0,
      preview: { first: true, root, title: "Preview" },
      spec,
      typeDelayMs: 1,
    });
    expect(field.value).toBe("");
    expect(result.results[0].status).toBe("passed");
  });
});

describe("render check targets", () => {
  it("points at a visible match, not a hidden 0×0 one", () => {
    const root = render(`
      <div id="mobile" data-box="0,0,0,0"><p>Public Launch</p></div>
      <div id="desktop"><p>Public Launch</p></div>
    `);
    const target = expectationElement(
      { dom: { text: "Public Launch" } },
      [],
      () => null,
      root
    );
    expect(target?.closest("#desktop")).not.toBeNull();
  });

  it("never points at a 0×0 or offscreen element", () => {
    render(`
      <p id="zero" data-box="0,0,0,0">a</p>
      <p id="off" data-box="-9999,-9999,40,40">b</p>
      <p id="ok">c</p>
    `);
    expect(isPointable(byId("zero"))).toBe(false);
    expect(isPointable(byId("off"))).toBe(false);
    expect(isPointable(byId("ok"))).toBe(true);
  });

  it("points past a scrolling table's edge, which scrolling reaches", () => {
    render(`
      <div id="table" style="overflow-x: auto" data-box="0,0,1600,400">
        <button id="menu" data-box="2520,100,32,32">Open menu</button>
        <button id="beyond" data-box="9000,100,32,32">Gone</button>
      </div>`);
    Object.defineProperty(byId("table"), "scrollWidth", { value: 2600 });
    expect(isPointable(byId("menu"))).toBe(true);
    expect(isPointable(byId("beyond"))).toBe(false);
  });

  it("scrolls to a control its table clips, though it's in the window", () => {
    render(`
      <div id="table" style="overflow-x: auto" data-box="0,0,800,400">
        <button id="menu" data-box="900,100,32,32">Open menu</button>
        <button id="shown" data-box="100,100,32,32">Edit</button>
      </div>`);
    expect(inViewport(byId("menu"))).toBe(false);
    expect(inViewport(byId("shown"))).toBe(true);
  });
});

describe("controls of a component that isn't pressable", () => {
  const game = `
    <section id="game" data-slot="crate-pusher" data-box="0,0,700,1600">
      <a href="/" id="home" data-box="0,0,200,40">Return home</a>
      <fieldset id="board" aria-label="Board" tabindex="0" data-box="0,60,600,600"></fieldset>
      <fieldset aria-label="Movement controls" data-box="0,700,300,100">
        <button id="up" aria-label="Move up" data-box="0,700,80,40">^</button>
        <button id="left" aria-label="Move left" data-box="0,750,80,40">&lt;</button>
      </fieldset>
      <button id="start" data-box="0,900,200,40">Start</button>
    </section>`;

  it("picks the part the step names", () => {
    render(game);
    const step = { ref: "c1", action: "move", args: ["left"] };
    expect(controlOf(byId("game"), step).id).toBe("left");
    expect(controlOf(byId("game"), { ref: "c1", action: "start" }).id).toBe(
      "start"
    );
  });

  it("never falls back to an unrelated link or button", () => {
    render(game);
    const control = controlOf(byId("game"), { ref: "c1", action: "undo" });
    // Its keyboard surface, the board: not "Return home", not "Move up".
    expect(control.id).toBe("board");
    byId("board").remove();
    expect(controlOf(byId("game"), { ref: "c1", action: "undo" }).id).toBe(
      "game"
    );
  });

  it("points at a playfield button, and a calendar's grid, not a day", () => {
    render(`
      <section id="breaker" data-box="0,0,700,1000">
        <button id="field" aria-label="Playfield" data-box="0,0,640,480"></button>
        <button id="start-game" data-box="0,500,200,40">Start game</button>
      </section>
      <div id="calendar" data-box="0,0,300,300">
        <button id="prev" aria-label="Previous month" data-box="0,0,40,40"></button>
        <table><tbody id="days" data-box="0,40,300,260">
          <tr><td role="gridcell" tabindex="0" data-box="0,40,40,40">1</td></tr>
        </tbody></table>
      </div>`);
    expect(
      controlOf(byId("breaker"), { ref: "c1", action: "moveLeft" }).id
    ).toBe("field");
    expect(
      controlOf(byId("calendar"), {
        ref: "c2",
        action: "setValue",
        args: ["2026-10-16"],
      }).id
    ).toBe("days");
  });

  it("still finds the field inside a wrapper", () => {
    render(
      '<div id="combo"><input id="query" role="combobox" /><button>v</button></div>'
    );
    expect(controlOf(byId("combo"), { ref: "c1", action: "setQuery" }).id).toBe(
      "query"
    );
  });

  it("points at the open drawer, not the trigger behind it", () => {
    const root = render(`
      <div id="drawer-root">
        <button id="trigger" aria-haspopup="dialog" aria-expanded="true" aria-controls="panel">Open Quest Log</button>
        <div id="panel" role="dialog" aria-label="Daily Quest"><button>Increase</button></div>
      </div>`);
    const [gesture] = planStep(
      { ref: "c1", action: "setSnapPoint", args: [0.3] },
      byId("drawer-root"),
      root
    );
    expect(gesture.element.id).toBe("panel");
  });
});

describe("steps whose component isn't named on the page", () => {
  it("resolves an accordion item label to its accordion and item", () => {
    const root = render(`
      <div id="faq">
        <button id="item-1" aria-expanded="false">Is it accessible?</button>
        <button id="item-2" aria-expanded="false">Is it styled?</button>
      </div>`);
    const snapshot: AgentComponent[] = [
      {
        ref: "c1",
        component: "accordion",
        label: "FAQ",
        actions: ["open", "close"],
        items: [
          { value: "item-1", label: "Is it accessible?" },
          { value: "item-2", label: "Is it styled?" },
        ],
      },
    ];
    const step = { ref: "Is it styled?", action: "open" };
    const scoped = scopeStep(
      step,
      snapshot,
      (ref) => (ref === "c1" ? byId("faq") : null),
      root
    );
    expect(scoped.element?.id).toBe("faq");
    // The bridge needs the item's label to know which item to open.
    expect(scoped.step.ref).toBe("Is it styled?");
    const [gesture] = planStep(scoped.step, scoped.element, root, scoped.item);
    expect(gesture.element.id).toBe("item-2");
  });

  it("resolves a place that names the preview's own region", () => {
    const root = render(`
      <button id="trigger" aria-haspopup="menu" aria-expanded="true" aria-controls="menu">Open</button>
      <div id="menu" role="menu"><div role="menuitem" id="profile">Profile</div></div>`);
    const snapshot: AgentComponent[] = [
      {
        ref: "c1",
        component: "menu",
        label: "Open",
        actions: ["setOpen", "press"],
      },
    ];
    const scoped = scopeStep(
      { ref: "Preview > menu", action: "press", args: ["Profile"] },
      snapshot,
      (ref) => (ref === "c1" ? byId("trigger") : null),
      root
    );
    expect(scoped.element?.id).toBe("trigger");
    const [gesture] = planStep(scoped.step, scoped.element, root);
    expect(gesture.element.id).toBe("profile");
  });

  it("leaves a region place that names several menus to the bridge", () => {
    const root = render(`
      <div id="menu" role="menu"><div id="sub" role="menu"></div></div>`);
    const snapshot: AgentComponent[] = [
      {
        ref: "c1",
        component: "menu",
        label: "Game options",
        actions: ["press"],
      },
      { ref: "c2", component: "menu", label: "Invite", actions: ["press"] },
    ];
    const elements: Record<string, HTMLElement> = {
      c1: byId("menu"),
      c2: byId("sub"),
    };
    const scoped = scopeStep(
      { ref: "Preview > menu", action: "press", args: ["Hard"] },
      snapshot,
      (ref) => elements[ref] ?? null,
      root
    );
    expect(scoped.error).toBeUndefined();
    expect(scoped.step.ref).toBe("Preview > menu");
    expect(scoped.element?.id).toBe("menu");
  });

  it("presses the closed tab a field hides behind", () => {
    const root = render(`
      <div role="tablist">
        <button role="tab" aria-selected="true">Audio</button>
        <button role="tab" id="display" aria-selected="false">Display</button>
      </div>`);
    const snapshot: AgentComponent[] = [
      {
        ref: "closed",
        component: "closed",
        actions: [],
        closed: ["Password", "Display"],
      } as AgentComponent,
    ];
    const scoped = scopeStep(
      { ref: "Player tag", action: "setValue", args: ["ORC"] },
      snapshot,
      () => null,
      root
    );
    expect(scoped.element).toBeNull();
    expect(scoped.reveal?.id).toBe("display");
  });

  it("hands the player the component once the step revealed it", async () => {
    const root = render('<div id="slot"></div>');
    let open = false;
    const agent = {
      snapshot: (): AgentComponent[] =>
        open
          ? [
              {
                ref: "c9",
                component: "tooltip",
                label: "Add to library",
                actions: ["setOpen"],
                open: true,
              },
            ]
          : [],
      subscribe: () => () => undefined,
      act: () => {
        open = true;
        byId("slot").innerHTML = '<div id="tip" role="tooltip">Add</div>';
        return Promise.resolve({ ok: true, steps: [], values: {} });
      },
    } as unknown as Agent;
    const seen: (Element | null)[] = [];
    const behavior: Behavior = {
      id: "show",
      title: "Show",
      intent: "Show it",
      steps: [{ ref: "tooltip", action: "setOpen", args: [true] }],
      expect: [{ ref: "tooltip", state: { open: true } }],
    };
    await runBehaviors({
      agent,
      elementOf: (ref) => (ref === "c9" ? byId("tip") : null),
      expectTimeoutMs: 0,
      hooks: {
        afterStep: (info: StepInfo) => {
          seen.push(info.element);
        },
      },
      preview: { first: true, root, title: "Preview" },
      spec: defineBehaviors({ item: "tooltip", behaviors: [behavior] }),
    });
    expect(seen.map((element) => element?.id)).toEqual(["tip"]);
  });
});
