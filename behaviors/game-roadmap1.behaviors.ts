import { defineBehaviors } from "@/lib/behaviors/define";

// Game Roadmap 1 is a static quest log (decision Q4): a render check. It has
// no buttons to press.
export default defineBehaviors({
  item: "game-roadmap1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the quest log",
      intent: "See the Quest Log headline and its description",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Quest Log" } },
        { dom: { text: "Your journey through the 8bitcn universe" } },
      ],
    },
    {
      id: "quests",
      title: "Shows every quest",
      intent: "Read the quests from the first to the final one",
      steps: [],
      expect: [
        { dom: { text: "Gather the Party" } },
        { dom: { text: "Cross the Marshlands" } },
        { dom: { text: "Siege of Ember Citadel" } },
        { dom: { text: "The Underforge" } },
        { dom: { text: "Face the Lich King" } },
        { dom: { text: "Claim the Crown" } },
      ],
    },
  ],
});
