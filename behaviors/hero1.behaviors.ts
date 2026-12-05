import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "hero1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the hero",
      intent: "See the headline, subtitle and badge",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "BUILD YOUR RETRO EMPIRE" } },
        { dom: { text: "The 8-bit component library for modern builders" } },
        { dom: { selector: "[data-slot='badge']", text: "Open Source" } },
      ],
    },
    {
      id: "start-quest",
      title: "Press START QUEST",
      intent: "Take the main call to action",
      steps: [{ ref: "START QUEST", action: "press" }],
      expect: [{ ref: "START QUEST", state: { actions: ["press"] } }],
    },
    {
      id: "view-lore",
      title: "Press VIEW LORE",
      intent: "Take the secondary call to action",
      steps: [{ ref: "VIEW LORE", action: "press" }],
      expect: [{ ref: "VIEW LORE", state: { actions: ["press"] } }],
    },
  ],
});
