import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "retro-mode-switcher",
  behaviors: [
    {
      id: "dark",
      title: "Turn the lights out",
      intent: "Switch the site to dark mode",
      steps: [{ ref: "Lights out", action: "setPressed", args: [true] }],
      expect: [
        { ref: "Lights out", state: { pressed: true } },
        { dom: { selector: "[data-mode='dark'][aria-pressed='true']" } },
      ],
    },
    {
      id: "light",
      title: "Turn the lights back on",
      intent: "Switch the site back to light mode",
      steps: [{ ref: "Lights out", action: "setPressed", args: [false] }],
      expect: [
        { ref: "Lights out", state: { pressed: false } },
        { dom: { selector: "[data-mode='light'][aria-pressed='false']" } },
        { change: { key: "pressed", ref: "Lights out", value: false } },
      ],
    },
  ],
});
