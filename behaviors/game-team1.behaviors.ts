import { defineBehaviors } from "@/lib/behaviors/define";

// Game Team 1 is a static party grid of player profile cards (decision Q4): a
// render check. It has no buttons to press.
export default defineBehaviors({
  item: "game-team1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the party",
      intent: "See the Your Party headline and its description",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Your Party" } },
        { dom: { text: "The squad that ships together, wins together" } },
      ],
    },
    {
      id: "members",
      title: "Shows all four members",
      intent: "Read each party member's name",
      steps: [],
      expect: [
        { dom: { text: "Orc" } },
        { dom: { text: "Goblin" } },
        { dom: { text: "Ogre" } },
        { dom: { text: "Troll" } },
      ],
    },
  ],
});
