import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "pricing1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the tiers",
      intent: "See the headline and the three tiers with their prices",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Choose Your Tier" } },
        { dom: { text: "Squire" } },
        { dom: { text: "Knight" } },
        { dom: { text: "Legend" } },
        { dom: { text: "$29" } },
        { dom: { selector: "[data-slot='badge']", text: "POPULAR" } },
      ],
    },
    {
      id: "press-ctas",
      title: "Press each tier's button",
      intent: "Pick a tier",
      steps: [
        { ref: "START FREE", action: "press" },
        { ref: "GO KNIGHT", action: "press" },
        { ref: "GO LEGEND", action: "press" },
      ],
      expect: [
        { ref: "START FREE", state: { actions: ["press"] } },
        { ref: "GO KNIGHT", state: { actions: ["press"] } },
        { ref: "GO LEGEND", state: { actions: ["press"] } },
      ],
    },
  ],
});
