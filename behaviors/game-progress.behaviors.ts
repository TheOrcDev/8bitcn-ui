import { defineBehaviors } from "@/lib/behaviors/define";

// Game Progress reads out three bars: Health and Mana are hud-bar primitives
// (setValue, damage, heal), Experience is a read-only UI SDK Progress.
export default defineBehaviors({
  item: "game-progress",
  behaviors: [
    {
      id: "read-health-mana",
      title: "Read Health and Mana",
      intent: "Read the player's health and mana",
      steps: [],
      expect: [
        {
          ref: "Health",
          state: { value: 75, max: 100, percent: 75, low: false },
        },
        { ref: "Mana", state: { value: 45, max: 100, percent: 45 } },
      ],
    },
    {
      id: "read-experience",
      title: "Read Experience",
      intent: "Read how far the player is to the next level",
      steps: [],
      expect: [
        { ref: "Experience", state: { value: 90, max: 100 } },
        { dom: { text: "90%" } },
      ],
    },
  ],
});
