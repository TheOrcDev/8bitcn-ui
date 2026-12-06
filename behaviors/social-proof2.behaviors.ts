import { defineBehaviors } from "@/lib/behaviors/define";

// Social Proof 2 is a static testimonial grid (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "social-proof2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the wall of fame",
      intent: "See the Wall of Fame headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Wall of Fame" } },
        { dom: { text: "What the guild is saying" } },
      ],
    },
    {
      id: "sections",
      title: "Shows the four testimonials",
      intent: "Read who said what",
      steps: [],
      expect: [
        { dom: { text: "PixelKnight" } },
        { dom: { text: "CodeMage42" } },
        { dom: { text: "DungeonMaster" } },
        { dom: { text: "RetroRogue" } },
        { dom: { text: "/ Game Dev" } },
      ],
    },
  ],
});
