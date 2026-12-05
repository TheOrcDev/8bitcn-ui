import { defineBehaviors } from "@/lib/behaviors/define";

// Victory Screen is static (decision Q4): a render check of the title, the
// stats and the rewards.
export default defineBehaviors({
  item: "victory-screen",
  behaviors: [
    {
      id: "read-title",
      title: "Read the victory",
      intent: "See the VICTORY! title and the battle stats",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "VICTORY!" } },
        { dom: { role: "alert", text: "Gold Gained" } },
        { dom: { text: "+1450" } },
      ],
    },
    {
      id: "read-rewards",
      title: "Read the rewards",
      intent: "See which items dropped and how rare they are",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Items Obtained" } },
        { dom: { selector: "[data-slot='item']", count: 6 } },
        { dom: { selector: "[data-slot='item']", text: "Dragon Scale" } },
        { dom: { text: "legendary" } },
      ],
    },
  ],
});
