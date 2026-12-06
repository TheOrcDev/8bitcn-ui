import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "hero2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the split hero",
      intent: "See the headline, subtitle, badges and the picture",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "SHIP FASTER" } },
        { dom: { text: "Retro components for the modern web" } },
        { dom: { selector: "[data-slot='badge']", text: "React" } },
        { dom: { role: "img", name: "Hero 2" } },
      ],
    },
    {
      id: "docs",
      title: "Press DOCS",
      intent: "Take the secondary call to action",
      steps: [{ ref: "DOCS", action: "press" }],
      expect: [{ ref: "DOCS", state: { actions: ["press"] } }],
    },
    {
      id: "build",
      title: "Press BUILD",
      intent: "Take the main call to action",
      previewTitle: "Hero 2 — Split",
      steps: [{ ref: "BUILD", action: "press" }],
      expect: [{ ref: "BUILD", state: { actions: ["press"] } }],
    },
  ],
});
