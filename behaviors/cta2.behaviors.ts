import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "cta2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the use cases",
      intent: "See the Built For You headline and its four audiences",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Built For You" } },
        { dom: { text: "Indie Developers" } },
        { dom: { text: "Marketers" } },
        { dom: { text: "Game Developers" } },
        { dom: { text: "Designers" } },
        { dom: { selector: "[data-slot='badge']", text: "POPULAR" } },
      ],
    },
    {
      id: "press-ctas",
      title: "Press each use case's button",
      intent: "Pick the path that fits you",
      steps: [
        { ref: "START BUILDING", action: "press" },
        { ref: "SEE TEMPLATES", action: "press" },
        { ref: "VIEW GAME BLOCKS", action: "press" },
        { ref: "EXPLORE COMPONENTS", action: "press" },
      ],
      expect: [
        { ref: "START BUILDING", state: { actions: ["press"] } },
        { ref: "EXPLORE COMPONENTS", state: { actions: ["press"] } },
      ],
    },
  ],
});
