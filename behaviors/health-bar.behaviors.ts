import { defineBehaviors } from "@/lib/behaviors/define";

// Health Bar runs on the hud-bar primitive (components/ui/8bit/primitives/hud-bar.ts):
// an agent reads value, max and percent, and calls setValue, damage or heal.
export default defineBehaviors({
  item: "health-bar",
  behaviors: [
    {
      id: "read",
      title: "Read Default health",
      intent: "Read the bar's value, max and percent",
      steps: [],
      expect: [
        {
          ref: "Default health",
          state: { value: 75, max: 100, percent: 75, low: false },
        },
      ],
    },
    {
      id: "drop-to-30",
      title: "Take damage down to 30 HP",
      intent: "Set the value to 30, which turns on the low style",
      steps: [{ ref: "Default health", action: "setValue", args: [30] }],
      expect: [
        { ref: "Default health", state: { value: 30, percent: 30, low: true } },
        {
          change: {
            key: "value",
            ref: "Default health",
            value: 30,
            source: "agent",
          },
        },
        { dom: { selector: "[data-slot='hud-bar-indicator'][data-low]" } },
      ],
    },
    {
      id: "refuse-over-max",
      title: "Refuse health over max",
      intent: "Ask for more than max and get refused",
      steps: [{ ref: "Default health", action: "setValue", args: [150] }],
      expect: [
        { ref: "Default health", refused: "from 0 to 100" },
        { ref: "Default health", state: { value: 30 } },
      ],
    },
    {
      id: "heal",
      title: "Heal to full",
      intent: "Refill the bar to max",
      steps: [{ ref: "Default health", action: "heal", args: [] }],
      expect: [
        {
          ref: "Default health",
          state: { value: 100, percent: 100, low: false, full: true },
        },
      ],
    },
  ],
});
