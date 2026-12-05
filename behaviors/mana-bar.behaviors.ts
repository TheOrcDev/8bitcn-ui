import { defineBehaviors } from "@/lib/behaviors/define";

// Mana Bar runs on the hud-bar primitive (components/ui/8bit/primitives/hud-bar.ts):
// an agent reads value, max and percent, and calls setValue, damage or heal.
export default defineBehaviors({
  item: "mana-bar",
  behaviors: [
    {
      id: "read",
      title: "Read Default mana",
      intent: "Read the bar's value, max and percent",
      steps: [],
      expect: [
        {
          ref: "Default mana",
          state: { value: 75, max: 100, percent: 75, low: false },
        },
      ],
    },
    {
      id: "drop-to-30",
      title: "Spend mana down to 30",
      intent: "Set the value to 30, which turns on the low style",
      steps: [{ ref: "Default mana", action: "setValue", args: [30] }],
      expect: [
        { ref: "Default mana", state: { value: 30, percent: 30, low: true } },
        {
          change: {
            key: "value",
            ref: "Default mana",
            value: 30,
            source: "agent",
          },
        },
        { dom: { selector: "[data-slot='hud-bar-indicator'][data-low]" } },
      ],
    },
    {
      id: "refuse-over-max",
      title: "Refuse mana over max",
      intent: "Ask for more than max and get refused",
      steps: [{ ref: "Default mana", action: "setValue", args: [150] }],
      expect: [
        { ref: "Default mana", refused: "from 0 to 100" },
        { ref: "Default mana", state: { value: 30 } },
      ],
    },
    {
      id: "restore",
      title: "Restore mana to full",
      intent: "Refill the bar to max",
      steps: [{ ref: "Default mana", action: "heal", args: [] }],
      expect: [
        {
          ref: "Default mana",
          state: { value: 100, percent: 100, low: false, full: true },
        },
      ],
    },
  ],
});
