import { defineBehaviors } from "@/lib/behaviors/define";

// The title screen's five entries. Each entry is an 8bit Button; the
// game-menu primitive (components/ui/8bit/primitives/game-menu.ts) around
// them holds the entry pressed last as its value and reports it to onSelect.
export default defineBehaviors({
  item: "main-menu",
  behaviors: [
    {
      id: "press-start-game",
      title: "Press START GAME",
      intent: "Choose START GAME from the Main Menu",
      steps: [{ ref: "START GAME", action: "press" }],
      expect: [
        { ref: "Main Menu", state: { value: "start-game" } },
        { change: { key: "value", value: "start-game" } },
      ],
    },
    {
      id: "press-options",
      title: "Press OPTIONS",
      intent: "Choose OPTIONS from the Main Menu",
      steps: [{ ref: "OPTIONS", action: "press" }],
      expect: [
        { ref: "Main Menu", state: { value: "options" } },
        { change: { key: "value", value: "options" } },
      ],
    },
    {
      id: "press-high-scores",
      title: "Press HIGH SCORES",
      intent: "Choose HIGH SCORES from the Main Menu",
      steps: [{ ref: "HIGH SCORES", action: "press" }],
      expect: [
        { ref: "Main Menu", state: { value: "high-scores" } },
        { change: { key: "value", value: "high-scores" } },
      ],
    },
    {
      id: "press-multiplayer",
      title: "Press MULTIPLAYER",
      intent: "Choose MULTIPLAYER from the Main Menu",
      steps: [{ ref: "MULTIPLAYER", action: "press" }],
      expect: [
        { ref: "Main Menu", state: { value: "multiplayer" } },
        { change: { key: "value", value: "multiplayer" } },
      ],
    },
    {
      id: "press-quit",
      title: "Press QUIT",
      intent: "Choose QUIT from the Main Menu",
      steps: [{ ref: "QUIT", action: "press" }],
      expect: [
        { ref: "Main Menu", state: { value: "quit" } },
        { change: { key: "value", value: "quit" } },
      ],
    },
    {
      id: "choose-by-name",
      title: "Choose START GAME by name",
      intent: "Pick an entry with setValue instead of a press",
      steps: [{ ref: "Main Menu", action: "setValue", args: ["Start Game"] }],
      expect: [{ ref: "Main Menu", state: { value: "start-game" } }],
    },
    {
      id: "refuse-unknown",
      title: "Refuse an entry the menu lacks",
      intent: "Learn the menu's entries from the refusal",
      steps: [{ ref: "Main Menu", action: "setValue", args: ["Load Game"] }],
      expect: [{ ref: "Main Menu", refused: "No item" }],
    },
  ],
});
