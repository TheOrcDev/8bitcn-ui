import { defineBehaviors } from "@/lib/behaviors/define";

// Feature 2 is a static step list (decision Q4): a render check. It has no
// buttons to press.
export default defineBehaviors({
  item: "feature2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the step list",
      intent: "See the How It Works headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "How It Works" } },
        { dom: { text: "Four steps to retro glory" } },
      ],
    },
    {
      id: "steps",
      title: "Shows the four steps in order",
      intent: "Read each step's heading",
      steps: [],
      expect: [
        { dom: { selector: "h3", count: 4 } },
        { dom: { role: "heading", name: "Create Your Character" } },
        { dom: { role: "heading", name: "Explore the World" } },
        { dom: { role: "heading", name: "Battle Enemies" } },
        { dom: { role: "heading", name: "Collect Loot" } },
      ],
    },
  ],
});
