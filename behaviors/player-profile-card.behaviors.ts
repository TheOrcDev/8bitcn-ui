import { defineBehaviors } from "@/lib/behaviors/define";

// Player Profile Card: Health and Mana are hud-bar primitives that read the
// player's real HP and MP, Experience is a UI SDK Progress. The card has no
// buttons, so its behaviors read.
export default defineBehaviors({
  item: "player-profile-card",
  behaviors: [
    {
      id: "read-vitals",
      title: "Read HP and MP",
      intent: "Read the player's health and mana through the HUD bars",
      steps: [],
      expect: [
        { ref: "Health", state: { value: 850, max: 1000, percent: 85 } },
        { ref: "Mana", state: { value: 320, max: 400, percent: 80 } },
      ],
    },
    {
      id: "read-experience",
      title: "Read Experience",
      intent: "Read the XP earned toward the next level",
      steps: [],
      expect: [
        { ref: "Experience", state: { value: 7500, max: 10_000 } },
        { dom: { text: "7500/10000 XP" } },
      ],
    },
    {
      id: "read-profile",
      title: "Read name, level and class",
      intent: "See who the player is",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "OrcDev" } },
        { dom: { selector: "[data-slot='badge']", text: "Lv.25" } },
        { dom: { text: "Web Dev Warrior" } },
      ],
    },
  ],
});
