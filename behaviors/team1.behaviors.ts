import { defineBehaviors } from "@/lib/behaviors/define";

// Team 1 is a static team grid (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "team1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the team",
      intent: "See The Guild headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "The Guild" } },
        { dom: { text: "The people behind the pixels" } },
      ],
    },
    {
      id: "sections",
      title: "Shows all six members",
      intent: "Read each member's name, role and badge",
      steps: [],
      expect: [
        { dom: { text: "OrcDev" } },
        { dom: { text: "Founder / Lead Dev" } },
        { dom: { text: "PixelKnight" } },
        { dom: { text: "CodeMage" } },
        { dom: { text: "RetroRogue" } },
        { dom: { text: "DungeonMaster" } },
        { dom: { text: "SwordSmith" } },
        { dom: { text: "Community Manager" } },
      ],
    },
  ],
});
