import { describe, expect, it } from "vitest";

import {
  expectationElement,
  runBehaviors,
  type StepInfo,
  scopeStep,
} from "@/lib/behaviors/run";
import type { AgentComponent, AgentStep } from "@/lib/behaviors/types";
import {
  controlOf,
  inViewport,
  isPointable,
  planStep,
} from "@/lib/behaviors/visuals";
import {
  byId,
  createFakeAgent,
  renderPreview,
  specOf,
} from "@/lib/test-fixtures/behaviors";
import { installDataBoxRects } from "@/lib/test-fixtures/dom";

installDataBoxRects();

describe("typing out a value that gets refused", () => {
  it("leaves the field as the instant step would", async () => {
    const root = renderPreview('<input id="code" aria-label="Cheat code" />');
    const field = { value: "" };
    const agent = createFakeAgent(
      () => [
        {
          ref: "c1",
          component: "input",
          label: "Cheat code",
          actions: ["setValue"],
          value: field.value,
        },
      ],
      (step) => {
        const value = String(step.args?.[0]);
        if (value.length > 8) {
          return "Cheat code takes 8 characters";
        }
        field.value = value;
      }
    );
    const result = await runBehaviors({
      agent,
      elementOf: (ref) => (ref === "c1" ? byId("code") : null),
      expectTimeoutMs: 0,
      preview: { first: true, root, title: "Preview" },
      spec: specOf("input", {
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
      }),
      typeDelayMs: 1,
    });
    expect(field.value).toBe("");
    expect(result.results[0].status).toBe("passed");
  });
});

describe("render check targets", () => {
  it("points at a visible match, not a hidden 0×0 one", () => {
    const root = renderPreview(
      '<div id="mobile" data-box="0,0,0,0"><p>Public Launch</p></div><div id="desktop"><p>Public Launch</p></div>'
    );
    expect(
      expectationElement(
        { dom: { text: "Public Launch" } },
        [],
        () => null,
        root
      )?.closest("#desktop")
    ).not.toBeNull();
  });

  it("never points at a 0×0 or offscreen element", () => {
    renderPreview(
      '<p id="zero" data-box="0,0,0,0">a</p><p id="off" data-box="-9999,-9999,40,40">b</p><p id="ok">c</p>'
    );
    for (const [id, want] of [
      ["zero", false],
      ["off", false],
      ["ok", true],
    ] as const) {
      expect(isPointable(byId(id))).toBe(want);
    }
  });

  it("points past a scrolling table's edge, which scrolling reaches", () => {
    renderPreview(
      '<div id="table" style="overflow-x: auto" data-box="0,0,1600,400"><button id="menu" data-box="2520,100,32,32">Open menu</button><button id="beyond" data-box="9000,100,32,32">Gone</button></div>'
    );
    Object.defineProperty(byId("table"), "scrollWidth", { value: 2600 });
    expect(isPointable(byId("menu"))).toBe(true);
    expect(isPointable(byId("beyond"))).toBe(false);
  });

  it("scrolls to a control its table clips, though it's in the window", () => {
    renderPreview(
      '<div id="table" style="overflow-x: auto" data-box="0,0,800,400"><button id="menu" data-box="900,100,32,32">Open menu</button><button id="shown" data-box="100,100,32,32">Edit</button></div>'
    );
    expect(inViewport(byId("menu"))).toBe(false);
    expect(inViewport(byId("shown"))).toBe(true);
  });
});

describe("controls of a component that isn't pressable", () => {
  const game = `<section id="game" data-slot="crate-pusher" data-box="0,0,700,1600">
    <a href="/" id="home" data-box="0,0,200,40">Return home</a>
    <fieldset id="board" aria-label="Board" tabindex="0" data-box="0,60,600,600"></fieldset>
    <fieldset aria-label="Movement controls" data-box="0,700,300,100">
      <button id="up" aria-label="Move up" data-box="0,700,80,40">^</button>
      <button id="left" aria-label="Move left" data-box="0,750,80,40">&lt;</button>
    </fieldset>
    <button id="start" data-box="0,900,200,40">Start</button>
  </section>`;

  const breakerAndCalendar = `<section id="breaker" data-box="0,0,700,1000">
    <button id="field" aria-label="Playfield" data-box="0,0,640,480"></button>
    <button id="start-game" data-box="0,500,200,40">Start game</button>
  </section>
  <div id="calendar" data-box="0,0,300,300">
    <button id="prev" aria-label="Previous month" data-box="0,0,40,40"></button>
    <table><tbody id="days" data-box="0,40,300,260"><tr><td role="gridcell" tabindex="0" data-box="0,40,40,40">1</td></tr></tbody></table>
  </div>`;

  it.each<[string, string, [string, AgentStep, string][]]>([
    [
      "picks the part the step names",
      game,
      [
        ["game", { ref: "c1", action: "move", args: ["left"] }, "left"],
        ["game", { ref: "c1", action: "start" }, "start"],
      ],
    ],
    [
      "points at a playfield button, and a calendar's grid, not a day",
      breakerAndCalendar,
      [
        ["breaker", { ref: "c1", action: "moveLeft" }, "field"],
        [
          "calendar",
          { ref: "c2", action: "setValue", args: ["2026-10-16"] },
          "days",
        ],
      ],
    ],
    [
      "still finds the field inside a wrapper",
      '<div id="combo"><input id="query" role="combobox" /><button>v</button></div>',
      [["combo", { ref: "c1", action: "setQuery" }, "query"]],
    ],
  ])("%s", (_name, html, checks) => {
    renderPreview(html);
    for (const [rootId, step, expectedId] of checks) {
      expect(controlOf(byId(rootId), step).id).toBe(expectedId);
    }
  });

  it("never falls back to an unrelated link or button", () => {
    renderPreview(game);
    expect(controlOf(byId("game"), { ref: "c1", action: "undo" }).id).toBe(
      "board"
    );
    byId("board").remove();
    expect(controlOf(byId("game"), { ref: "c1", action: "undo" }).id).toBe(
      "game"
    );
  });

  it("points at the open drawer, not the trigger behind it", () => {
    const root = renderPreview(
      '<div id="drawer-root"><button id="trigger" aria-haspopup="dialog" aria-expanded="true" aria-controls="panel">Open Quest Log</button><div id="panel" role="dialog" aria-label="Daily Quest"><button>Increase</button></div></div>'
    );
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
    const root = renderPreview(
      '<div id="faq"><button id="item-1" aria-expanded="false">Is it accessible?</button><button id="item-2" aria-expanded="false">Is it styled?</button></div>'
    );
    const scoped = scopeStep(
      { ref: "Is it styled?", action: "open" },
      [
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
      ],
      (ref) => (ref === "c1" ? byId("faq") : null),
      root
    );
    expect(scoped.element?.id).toBe("faq");
    expect(scoped.step.ref).toBe("Is it styled?");
    expect(
      planStep(scoped.step, scoped.element, root, scoped.item)[0].element.id
    ).toBe("item-2");
  });

  it("resolves a place that names the preview's own region", () => {
    const root = renderPreview(
      '<button id="trigger" aria-haspopup="menu" aria-expanded="true" aria-controls="menu">Open</button><div id="menu" role="menu"><div role="menuitem" id="profile">Profile</div></div>'
    );
    const scoped = scopeStep(
      { ref: "Preview > menu", action: "press", args: ["Profile"] },
      [
        {
          ref: "c1",
          component: "menu",
          label: "Open",
          actions: ["setOpen", "press"],
        },
      ],
      (ref) => (ref === "c1" ? byId("trigger") : null),
      root
    );
    expect(scoped.element?.id).toBe("trigger");
    expect(planStep(scoped.step, scoped.element, root)[0].element.id).toBe(
      "profile"
    );
  });

  it("leaves a region place that names several menus to the bridge", () => {
    const root = renderPreview(
      '<div id="menu" role="menu"><div id="sub" role="menu"></div></div>'
    );
    const elements: Record<string, HTMLElement> = {
      c1: byId("menu"),
      c2: byId("sub"),
    };
    const scoped = scopeStep(
      { ref: "Preview > menu", action: "press", args: ["Hard"] },
      [
        {
          ref: "c1",
          component: "menu",
          label: "Game options",
          actions: ["press"],
        },
        { ref: "c2", component: "menu", label: "Invite", actions: ["press"] },
      ],
      (ref) => elements[ref] ?? null,
      root
    );
    expect(scoped.error).toBeUndefined();
    expect(scoped.step.ref).toBe("Preview > menu");
    expect(scoped.element?.id).toBe("menu");
  });

  it("presses the closed tab a field hides behind", () => {
    const root = renderPreview(
      '<div role="tablist"><button role="tab" aria-selected="true">Audio</button><button role="tab" id="display" aria-selected="false">Display</button></div>'
    );
    const scoped = scopeStep(
      { ref: "Player tag", action: "setValue", args: ["ORC"] },
      [
        {
          ref: "closed",
          component: "closed",
          actions: [],
          closed: ["Password", "Display"],
        } as AgentComponent,
      ],
      () => null,
      root
    );
    expect(scoped.element).toBeNull();
    expect(scoped.reveal?.id).toBe("display");
  });

  it("hands the player the component once the step revealed it", async () => {
    const root = renderPreview('<div id="slot"></div>');
    let open = false;
    const agent = createFakeAgent(
      () =>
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
      () => {
        open = true;
        byId("slot").innerHTML = '<div id="tip" role="tooltip">Add</div>';
      }
    );
    const seen: (Element | null)[] = [];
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
      spec: specOf("tooltip", {
        id: "show",
        title: "Show",
        intent: "Show it",
        steps: [{ ref: "tooltip", action: "setOpen", args: [true] }],
        expect: [{ ref: "tooltip", state: { open: true } }],
      }),
    });
    expect(seen.map((el) => el?.id)).toEqual(["tip"]);
  });
});
