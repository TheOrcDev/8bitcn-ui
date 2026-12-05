import { defineBehaviors } from "@/lib/behaviors/define";

// Timeline 1 is a static vertical timeline (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "timeline1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the timeline",
      intent: "See the How It Works headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "How It Works" } },
        { dom: { text: "From zero to retro in four steps" } },
      ],
    },
    {
      id: "sections",
      title: "Shows the four steps",
      intent: "Read each step of the timeline",
      steps: [],
      expect: [
        { dom: { text: "Install" } },
        { dom: { text: "Customize" } },
        { dom: { text: "Build" } },
        { dom: { text: "Ship" } },
      ],
    },
  ],
});
