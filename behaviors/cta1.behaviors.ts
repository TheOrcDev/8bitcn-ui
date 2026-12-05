import { defineBehaviors } from "@/lib/behaviors/define";

// CTA 1 is a static comparison table (decision Q4): a render check. It has no
// buttons to press.
export default defineBehaviors({
  item: "cta1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the comparison",
      intent: "See the Why Us? headline and the two columns it compares",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Why Us?" } },
        { dom: { text: "FEATURE" } },
        { dom: { text: "8bitcn" } },
        { dom: { text: "Others" } },
      ],
    },
    {
      id: "rows",
      title: "Shows every row",
      intent: "Read each feature with both answers",
      steps: [],
      expect: [
        { dom: { text: "Setup Time" } },
        { dom: { text: "2 minutes" } },
        { dom: { text: "Pixel Borders" } },
        { dom: { text: "Fun Factor" } },
        { dom: { text: "Corporate" } },
      ],
    },
  ],
});
