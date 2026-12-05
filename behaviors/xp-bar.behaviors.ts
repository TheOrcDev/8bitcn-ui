import { defineBehaviors } from "@/lib/behaviors/define";

// XP Bar runs on the hud-bar primitive (components/ui/8bit/primitives/hud-bar.ts):
// an agent reads value, max and percent, and calls setValue, damage or heal.
export default defineBehaviors({
  item: "xp-bar",
  behaviors: [
    {
      id: "read",
      title: "Read Default XP",
      intent: "Read the bar's value, max and percent",
      steps: [],
      expect: [
        {
          ref: "Default XP",
          state: { value: 65, max: 100, percent: 65, low: false },
        },
      ],
    },
    {
      id: "drop-to-30",
      title: "Drop XP to 30",
      intent: "Set the value to 30, which turns on the low style",
      steps: [{ ref: "Default XP", action: "setValue", args: [30] }],
      expect: [
        { ref: "Default XP", state: { value: 30, percent: 30, low: true } },
        {
          change: {
            key: "value",
            ref: "Default XP",
            value: 30,
            source: "agent",
          },
        },
        { dom: { selector: "[data-slot='hud-bar-indicator'][data-low]" } },
      ],
    },
    {
      id: "refuse-over-max",
      title: "Refuse XP over max",
      intent: "Ask for more than max and get refused",
      steps: [{ ref: "Default XP", action: "setValue", args: [150] }],
      expect: [
        { ref: "Default XP", refused: "from 0 to 100" },
        { ref: "Default XP", state: { value: 30 } },
      ],
    },
    {
      id: "fill",
      title: "Fill XP to level up",
      intent: "Refill the bar to max",
      steps: [{ ref: "Default XP", action: "heal", args: [] }],
      expect: [
        {
          ref: "Default XP",
          state: { value: 100, percent: 100, low: false, full: true },
        },
        // "Level up XP" already shows the message: both bars now do.
        {
          dom: {
            selector: "[data-slot='hud-bar-frame']",
            text: "LEVEL UP!",
            count: 2,
          },
        },
      ],
    },
  ],
});
