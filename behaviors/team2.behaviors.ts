import { defineBehaviors } from "@/lib/behaviors/define";

// Team 2 is a static changelog (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "team2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the changelog",
      intent: "See the Changelog headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Changelog" } },
        { dom: { text: "What we shipped and when" } },
      ],
    },
    {
      id: "sections",
      title: "Shows the three releases",
      intent: "Read each release and its date",
      steps: [],
      expect: [
        { dom: { text: "v2.0 — Block System" } },
        { dom: { text: "Mar 2026" } },
        { dom: { text: "v1.5 — Gaming Components" } },
        { dom: { text: "v1.0 — Public Launch" } },
        { dom: { text: "Jan 2026" } },
      ],
    },
  ],
});
