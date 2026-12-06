import { defineBehaviors } from "@/lib/behaviors/define";

// Character Sheet: Health and Mana are hud-bar primitives that read the
// character's real HP and MP (value and max), Experience is a UI SDK
// Progress. The attributes and stats are static text.
export default defineBehaviors({
  item: "character-sheet",
  behaviors: [
    {
      id: "read-vitals",
      title: "Read HP and MP",
      intent: "Read the character's health and mana through the HUD bars",
      steps: [],
      expect: [
        {
          ref: "Health",
          state: { value: 850, max: 1000, percent: 85, low: false },
        },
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
      id: "read-attributes",
      title: "Read the attributes",
      intent: "See the character's name, level and strength",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Orc" } },
        { dom: { selector: "[data-slot='badge']", text: "LV. 42" } },
        { dom: { text: "STR" } },
      ],
    },
  ],
});
