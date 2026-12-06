import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "checkbox",
  behaviors: [
    {
      id: "check",
      title: "Accept the terms",
      intent: "Check a checkbox",
      steps: [
        {
          ref: "Accept terms and conditions",
          action: "setChecked",
          args: [true],
        },
      ],
      expect: [
        { ref: "Accept terms and conditions", state: { checked: true } },
        { change: { key: "checked", value: true } },
      ],
    },
    {
      id: "uncheck",
      title: "Uncheck the terms",
      intent: "Uncheck a checkbox",
      steps: [
        {
          ref: "Accept terms and conditions",
          action: "setChecked",
          args: [false],
        },
      ],
      expect: [
        { ref: "Accept terms and conditions", state: { checked: false } },
      ],
    },
    {
      id: "indeterminate",
      title: "Finish a partly checked group",
      intent: "Check a checkbox that starts indeterminate",
      previewTitle: "Checkbox states",
      steps: [{ ref: "All side quests", action: "setChecked", args: [true] }],
      expect: [
        { ref: "All side quests", state: { checked: true } },
        { change: { key: "checked", ref: "All side quests", value: true } },
      ],
    },
    {
      id: "back-to-indeterminate",
      title: "Mark the group partly checked",
      intent: "Set a checkbox to indeterminate",
      previewTitle: "Checkbox states",
      steps: [
        {
          ref: "All side quests",
          action: "setChecked",
          args: ["indeterminate"],
        },
      ],
      expect: [{ ref: "All side quests", state: { checked: "indeterminate" } }],
    },
    {
      id: "disabled",
      title: "Disabled checkbox refuses",
      intent: "Learn that a disabled checkbox can't be changed",
      previewTitle: "Checkbox states",
      steps: [{ ref: "Hard mode", action: "setChecked", args: [false] }],
      expect: [
        { ref: "Hard mode", refused: "takes no setChecked" },
        { ref: "Hard mode", state: { checked: true, disabled: true } },
      ],
    },
    {
      id: "keyboard",
      title: "Checkbox pattern",
      intent: "Check roles, name and Space against the ARIA checkbox pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "checkbox", ref: "Accept terms and conditions" },
    },
  ],
});
