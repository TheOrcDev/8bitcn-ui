import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "switch",
  behaviors: [
    {
      id: "turn-on",
      title: "Turn on Airplane Mode",
      intent: "Turn a setting on",
      steps: [{ ref: "Airplane Mode", action: "setChecked", args: [true] }],
      expect: [
        { ref: "Airplane Mode", state: { checked: true } },
        { change: { key: "checked", value: true } },
      ],
    },
    {
      id: "turn-off",
      title: "Turn off Airplane Mode",
      intent: "Turn a setting off",
      steps: [{ ref: "Airplane Mode", action: "setChecked", args: [false] }],
      expect: [
        { ref: "Airplane Mode", state: { checked: false } },
        { change: { key: "checked", value: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Switch pattern",
      intent:
        "Check roles, name and Space/Enter against the ARIA switch pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "switch", ref: "Airplane Mode" },
    },
  ],
});
