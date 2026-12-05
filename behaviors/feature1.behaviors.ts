import { defineBehaviors } from "@/lib/behaviors/define";

// Feature 1 is a static card grid (decision Q4): a render check. It has no
// buttons to press.
export default defineBehaviors({
  item: "feature1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the feature grid",
      intent: "See the Game Features headline and its description",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Game Features" } },
        {
          dom: {
            text: "Everything you need for the ultimate retro experience",
          },
        },
      ],
    },
    {
      id: "cards",
      title: "Shows all six features",
      intent: "Read each feature card and its badge",
      steps: [],
      expect: [
        { dom: { text: "Battle System" } },
        { dom: { text: "Armor Crafting" } },
        { dom: { text: "World Map" } },
        { dom: { text: "Leaderboards" } },
        { dom: { text: "Chiptune Audio" } },
        { dom: { text: "Cloud Saves" } },
        { dom: { selector: "[data-slot='badge']", text: "COMING SOON" } },
      ],
    },
  ],
});
