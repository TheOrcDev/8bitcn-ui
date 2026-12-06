import { defineBehaviors } from "@/lib/behaviors/define";

// Spinner is static markup (decision Q4): a render check on its status role.
export default defineBehaviors({
  item: "spinner",
  behaviors: [
    {
      id: "status",
      title: "Both spinners announce Loading",
      intent: "Read each spinner as a Loading status",
      steps: [],
      expect: [{ dom: { role: "status", name: "Loading", count: 2 } }],
    },
  ],
});
