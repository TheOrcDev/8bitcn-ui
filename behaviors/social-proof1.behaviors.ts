import { defineBehaviors } from "@/lib/behaviors/define";

// Social Proof 1 is a static stats bar (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "social-proof1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the stats bar",
      intent: "See the Trusted by Builders headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Trusted by Builders" } },
        { dom: { text: "Join thousands of developers shipping retro UIs" } },
      ],
    },
    {
      id: "sections",
      title: "Shows the four stats",
      intent: "Read each number and what it counts",
      steps: [],
      expect: [
        { dom: { text: "1,700+" } },
        { dom: { text: "GitHub Stars" } },
        { dom: { text: "Components" } },
        { dom: { text: "Contributors" } },
        { dom: { text: "10K+" } },
        { dom: { text: "Downloads" } },
      ],
    },
  ],
});
