import { afterEach, describe, expect, it, vi } from "vitest";

import type { BehaviorSpec } from "@/lib/behaviors/types";

const spec: BehaviorSpec = {
  item: "button",
  behaviors: [
    {
      id: "press",
      title: "Press",
      intent: "Press it",
      steps: [{ ref: "Button", action: "press" }],
      expect: [{ dom: { text: "Button" } }],
    },
    {
      id: "disabled",
      title: "Disabled",
      intent: "Refused",
      previewTitle: "Button states",
      steps: [{ ref: "Disabled", action: "press" }],
      expect: [{ ref: "Disabled", refused: "disabled" }],
    },
  ],
};

vi.mock("@/behaviors", () => ({
  behaviorItems: {},
  behaviorLoaders: { button: () => Promise.resolve({ default: spec }) },
}));

const { behaviorTools } = await import("@/lib/webmcp-behavior-tools");

afterEach(() => {
  window.__8bitcn = undefined;
});

describe("list_behaviors", () => {
  it("lists each preview's own behaviors on a page with several previews", async () => {
    window.__8bitcn = {
      behaviors: {
        list: () => [
          { index: 0, name: "button", title: "Button" },
          { index: 1, name: "button", title: "Button states" },
          { index: 2, name: "button", title: "Button sizes" },
        ],
        run: () => Promise.reject(new Error("not used")),
      },
    };
    const list = behaviorTools.find((tool) => tool.name === "list_behaviors");
    const result = (await list?.execute({})) as {
      previews: { title: string; behaviors: { id: string }[] }[];
    };
    const ids = Object.fromEntries(
      result.previews.map((preview) => [
        preview.title,
        preview.behaviors.map((behavior) => behavior.id),
      ])
    );
    expect(ids).toEqual({
      Button: ["press"],
      "Button states": ["disabled"],
      "Button sizes": [],
    });
  });
});
