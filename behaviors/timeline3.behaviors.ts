import { defineBehaviors } from "@/lib/behaviors/define";

// Timeline 3 is a static zigzag roadmap (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "timeline3",
  behaviors: [
    {
      id: "renders",
      title: "Renders the roadmap",
      intent: "See the Roadmap headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Roadmap" } },
        { dom: { text: "Where we've been and where we're going" } },
      ],
    },
    {
      id: "sections",
      title: "Shows every milestone",
      intent: "Read each milestone on the roadmap",
      steps: [],
      expect: [
        { dom: { text: "Public Launch" } },
        { dom: { text: "Block System" } },
        { dom: { text: "Pro Templates" } },
        { dom: { text: "Animation Pack" } },
        { dom: { text: "Game UI Kit" } },
      ],
    },
  ],
});
