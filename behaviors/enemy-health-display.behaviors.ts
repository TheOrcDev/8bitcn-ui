import { defineBehaviors } from "@/lib/behaviors/define";

// Enemy Health Display runs on its own primitive
// (components/ui/8bit/primitives/enemy-health-display.ts): an agent reads the
// enemy's name, level and HP, and calls damage, heal or setValue.
export default defineBehaviors({
  item: "enemy-health-display",
  behaviors: [
    {
      id: "read",
      title: "Read the Fire Dragon",
      intent: "Read the enemy's name, level and HP",
      steps: [],
      expect: [
        {
          ref: "Fire Dragon",
          state: {
            name: "Fire Dragon",
            level: 25,
            value: 850,
            max: 1000,
            percent: 85,
            defeated: false,
          },
        },
        {
          dom: {
            selector: "[data-slot='enemy-health-display-health']",
            text: "850/1000",
          },
        },
      ],
    },
    {
      id: "take-damage",
      title: "Hit the Fire Dragon for 350",
      intent: "Deal damage and watch the HP drop",
      steps: [{ ref: "Fire Dragon", action: "damage", args: [350] }],
      expect: [
        { ref: "Fire Dragon", state: { value: 500, percent: 50, low: false } },
        {
          change: {
            key: "value",
            ref: "Fire Dragon",
            value: 500,
            source: "agent",
          },
        },
        {
          dom: {
            selector: "[data-slot='enemy-health-display-health']",
            text: "500/1000",
          },
        },
      ],
    },
    {
      id: "refuse-negative-damage",
      title: "Refuse negative damage",
      intent: "Ask for a negative hit and get refused",
      steps: [{ ref: "Fire Dragon", action: "damage", args: [-10] }],
      expect: [
        { ref: "Fire Dragon", refused: "damage takes an amount of 0 or more" },
        { ref: "Fire Dragon", state: { value: 500 } },
      ],
    },
    {
      id: "defeat",
      title: "Defeat the Fire Dragon",
      intent: "Bring HP to 0 and see the defeated state",
      steps: [{ ref: "Fire Dragon", action: "damage", args: [500] }],
      expect: [
        {
          ref: "Fire Dragon",
          state: { value: 0, percent: 0, low: true, defeated: true },
        },
        {
          dom: {
            selector: "[data-slot='enemy-health-display'][data-defeated]",
          },
        },
      ],
    },
    {
      id: "revive",
      title: "Revive to full HP",
      intent: "Heal the enemy back to max",
      steps: [{ ref: "Fire Dragon", action: "heal", args: [] }],
      expect: [
        {
          ref: "Fire Dragon",
          state: { value: 1000, percent: 100, defeated: false },
        },
      ],
    },
  ],
});
