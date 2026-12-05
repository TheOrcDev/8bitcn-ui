import { defineBehaviors } from "@/lib/behaviors/define";

// Skeleton is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "skeleton",
  behaviors: [
    {
      id: "renders",
      title: "Renders three placeholders",
      intent: "See the card and two text-line placeholders",
      steps: [],
      expect: [{ dom: { selector: "[data-slot='skeleton']", count: 3 } }],
    },
  ],
});
