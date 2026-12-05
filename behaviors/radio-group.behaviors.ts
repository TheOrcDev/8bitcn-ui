import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "radio-group",
  behaviors: [
    {
      id: "pick-compact",
      title: "Pick Compact",
      intent: "Choose one option from a group",
      steps: [{ ref: "Density", action: "setValue", args: ["Compact"] }],
      expect: [
        { ref: "Density", state: { value: "compact" } },
        { change: { key: "value", ref: "Density", value: "compact" } },
      ],
    },
    {
      id: "pick-default",
      title: "Pick Default",
      intent: "Switch to another option",
      steps: [{ ref: "Density", action: "setValue", args: ["Default"] }],
      expect: [{ ref: "Density", state: { value: "default" } }],
    },
    {
      id: "pick-comfortable",
      title: "Pick Comfortable",
      intent: "Go back to the starting option",
      steps: [{ ref: "Density", action: "setValue", args: ["Comfortable"] }],
      expect: [{ ref: "Density", state: { value: "comfortable" } }],
    },
    {
      id: "unknown",
      title: "Refuse an unknown option",
      intent: "Learn the options when one doesn't exist",
      steps: [{ ref: "Density", action: "setValue", args: ["Spacious"] }],
      expect: [
        {
          ref: "Density",
          refused: "Its items: Default, Comfortable, Compact",
        },
        { ref: "Density", state: { value: "comfortable" } },
      ],
    },
    {
      id: "keyboard",
      title: "Radio group pattern",
      intent: "Check roles, arrows and Space against the ARIA radio group",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "radio-group", ref: "Density" },
    },
  ],
});
