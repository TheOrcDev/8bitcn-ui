import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "toggle",
  behaviors: [
    {
      id: "press-on",
      title: "Turn Bold on",
      intent: "Press a toggle on",
      steps: [{ ref: "Toggle Bold", action: "setPressed", args: [true] }],
      expect: [
        { ref: "Toggle Bold", state: { pressed: true } },
        { change: { key: "pressed", ref: "Toggle Bold", value: true } },
      ],
    },
    {
      id: "press-off",
      title: "Turn Bold off",
      intent: "Press a toggle off",
      steps: [{ ref: "Toggle Bold", action: "setPressed", args: [false] }],
      expect: [{ ref: "Toggle Bold", state: { pressed: false } }],
    },
    {
      id: "toggle",
      title: "Flip Italic",
      intent: "Flip a toggle without knowing its state",
      steps: [{ ref: "Toggle Italic", action: "toggle" }],
      expect: [{ ref: "Toggle Italic", state: { pressed: true } }],
    },
    {
      id: "disabled",
      title: "Disabled toggle refuses",
      intent: "Learn that a disabled toggle can't be pressed",
      steps: [{ ref: "Toggle Disabled", action: "setPressed", args: [true] }],
      expect: [
        { ref: "Toggle Disabled", refused: "takes no setPressed" },
        { ref: "Toggle Disabled", state: { pressed: false, disabled: true } },
      ],
    },
  ],
});
