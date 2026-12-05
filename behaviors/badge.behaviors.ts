import { defineBehaviors } from "@/lib/behaviors/define";

// Badge is static markup (decision Q4): a 1–2 step render check instead of
// agent actions. It is the Phase 0 reference file for render checks.
export default defineBehaviors({
  item: "badge",
  behaviors: [
    {
      id: "renders",
      title: "Renders the badge",
      intent: "See the Badge label on the page",
      steps: [],
      expect: [{ dom: { selector: "[data-slot='badge']", text: "Badge" } }],
    },
    {
      id: "has-name",
      title: "Badge text is readable",
      intent: "Read the badge's text as its accessible name",
      steps: [],
      expect: [{ dom: { selector: "[data-slot='badge']", name: "Badge" } }],
    },
  ],
});
