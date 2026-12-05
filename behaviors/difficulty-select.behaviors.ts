import { defineBehaviors } from "@/lib/behaviors/define";

// The difficulty-select primitive (components/ui/8bit/primitives/difficulty-select.ts)
// holds the chosen difficulty; each difficulty is an 8bit Button.
export default defineBehaviors({
  item: "difficulty-select",
  behaviors: [
    {
      id: "read",
      title: "Read the difficulty",
      intent: "See which difficulty is chosen",
      steps: [],
      expect: [{ ref: "Select Difficulty", state: { value: "normal" } }],
    },
    {
      id: "pick-easy",
      title: "Press EASY",
      intent: "Choose the easy difficulty",
      steps: [{ ref: "EASY", action: "press" }],
      expect: [
        { ref: "Select Difficulty", state: { value: "easy" } },
        { change: { key: "value", value: "easy" } },
        {
          dom: {
            selector: "[data-slot='button'][aria-pressed='true']",
            name: "EASY",
          },
        },
      ],
    },
    {
      id: "pick-hard",
      title: "Choose Hard",
      intent: "Set the difficulty by name",
      inputs: {
        difficulty: {
          type: "string",
          default: "Hard",
          enum: ["Easy", "Normal", "Hard"],
        },
      },
      steps: [
        {
          ref: "Select Difficulty",
          action: "setValue",
          args: ["{{difficulty}}"],
        },
      ],
      expect: [
        { ref: "Select Difficulty", state: { value: "{{difficulty}}" } },
      ],
    },
    {
      id: "refuse-unknown",
      title: "Refuse a Nightmare difficulty",
      intent: "Learn the difficulties from the refusal",
      steps: [
        { ref: "Select Difficulty", action: "setValue", args: ["Nightmare"] },
      ],
      expect: [
        { ref: "Select Difficulty", refused: "No item" },
        { ref: "Select Difficulty", state: { value: "hard" } },
      ],
    },
    {
      id: "back-to-normal",
      title: "Press NORMAL",
      intent: "Go back to the normal difficulty",
      steps: [{ ref: "NORMAL", action: "press" }],
      expect: [{ ref: "Select Difficulty", state: { value: "normal" } }],
    },
  ],
});
