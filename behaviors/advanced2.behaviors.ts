import { defineBehaviors } from "@/lib/behaviors/define";

// Advanced 2 is a static stats dashboard. Its bars are read-only Progress
// primitives, so the bridge reads their values.
export default defineBehaviors({
  item: "advanced2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the dashboard",
      intent: "See the Stats Dashboard headline and its four metrics",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Stats Dashboard" } },
        { dom: { text: "Total XP Earned" } },
        { dom: { text: "4.2M" } },
        { dom: { text: "+2 this week" } },
      ],
    },
    {
      id: "read-bars",
      title: "Read the metric bars",
      intent: "Read how full each metric's bar is",
      steps: [],
      expect: [
        { ref: "Active Players", state: { value: 78 } },
        { ref: "Gold Collected", state: { value: 45 } },
        { ref: "Avg Player Level", state: { value: 68 } },
      ],
    },
  ],
});
