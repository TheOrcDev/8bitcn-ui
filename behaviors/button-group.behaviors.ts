import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "button-group",
  behaviors: [
    {
      id: "press-left",
      title: "Press Left",
      intent: "Press the first button of a group",
      steps: [{ ref: "Left", action: "press" }],
      expect: [{ ref: "Left", state: { component: "button" } }],
    },
    {
      id: "press-center",
      title: "Press Center",
      intent: "Press the middle button of a group",
      steps: [{ ref: "Center", action: "press" }],
      expect: [{ ref: "Center", state: { component: "button" } }],
    },
    {
      id: "press-right",
      title: "Press Right",
      intent: "Press the last button of a group",
      steps: [{ ref: "Right", action: "press" }],
      expect: [{ ref: "Right", state: { component: "button" } }],
    },
    {
      id: "toolbar",
      title: "The group lists its buttons",
      intent: "Read which buttons a group holds",
      steps: [],
      expect: [
        {
          ref: "Action group",
          state: {
            component: "toolbar",
            buttons: ["Left", "Center", "Right"],
          },
        },
        {
          dom: {
            selector: "[data-slot='toolbar-button'][tabindex='0']",
            count: 1,
          },
        },
      ],
    },
    {
      id: "vertical",
      title: "Press Defend in a vertical group",
      intent: "Press a button of a vertical group",
      previewTitle: "Button Group vertical",
      steps: [{ ref: "Defend", action: "press" }],
      expect: [
        {
          ref: "Battle actions",
          state: { buttons: ["Attack", "Defend", "Run"] },
        },
      ],
    },
    {
      id: "keyboard",
      title: "Toolbar pattern",
      intent:
        "Check that the group is one tab stop with arrow keys between its buttons",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "toolbar", ref: "Action group" },
    },
  ],
});
