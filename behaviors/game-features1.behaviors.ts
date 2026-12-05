import { defineBehaviors } from "@/lib/behaviors/define";

// Game Features 1 is a static skill tree. Each skill's bar is a read-only
// Progress primitive named after the skill. It has no buttons to press.
export default defineBehaviors({
  item: "game-features1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the skill tree",
      intent: "See the Skill Tree headline and its six skills",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Skill Tree" } },
        { dom: { text: "Accessibility" } },
        { dom: { text: "Icon Pack" } },
        { dom: { selector: "[data-slot='badge']", text: "LOCKED", count: 2 } },
      ],
    },
    {
      id: "read-skills",
      title: "Read the skill bars",
      intent: "Read which skills are maxed out and which are still locked",
      steps: [],
      expect: [
        { ref: "Components", state: { value: 100 } },
        { ref: "Dark Mode", state: { value: 100 } },
        { ref: "Templates", state: { value: 0 } },
        { ref: "Icon Pack", state: { value: 0 } },
      ],
    },
  ],
});
