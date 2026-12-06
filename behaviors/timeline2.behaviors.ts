import { defineBehaviors } from "@/lib/behaviors/define";

// Timeline 2 is a static horizontal timeline (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "timeline2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the quest line",
      intent: "See The Quest Line headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "The Quest Line" } },
        { dom: { text: "Your path from idea to launch" } },
      ],
    },
    {
      id: "sections",
      title: "Shows the four stages",
      intent: "Read each stage of the quest line",
      steps: [],
      expect: [
        { dom: { text: "Design" } },
        { dom: { text: "Develop" } },
        { dom: { text: "Test" } },
        { dom: { text: "Deploy" } },
      ],
    },
  ],
});
