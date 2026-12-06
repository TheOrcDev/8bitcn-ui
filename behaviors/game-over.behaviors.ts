import { defineBehaviors } from "@/lib/behaviors/define";

// The game over screen's two entries. Each entry is an 8bit Button; the
// game-menu primitive (components/ui/8bit/primitives/game-menu.ts) around
// them holds the entry pressed last as its value and reports it to onSelect.
export default defineBehaviors({
  item: "game-over",
  behaviors: [
    {
      id: "press-retry",
      title: "Press Retry",
      intent: "Choose Retry from the Game Over",
      steps: [{ ref: "Retry", action: "press" }],
      expect: [
        { ref: "Game Over", state: { value: "retry" } },
        { change: { key: "value", value: "retry" } },
      ],
    },
    {
      id: "press-exit",
      title: "Press Exit",
      intent: "Choose Exit from the Game Over",
      steps: [{ ref: "Exit", action: "press" }],
      expect: [
        { ref: "Game Over", state: { value: "exit" } },
        { change: { key: "value", value: "exit" } },
      ],
    },
    {
      id: "choose-by-name",
      title: "Choose Retry by name",
      intent: "Pick an entry with setValue instead of a press",
      steps: [{ ref: "Game Over", action: "setValue", args: ["Retry"] }],
      expect: [{ ref: "Game Over", state: { value: "retry" } }],
    },
    {
      id: "refuse-unknown",
      title: "Refuse an entry the menu lacks",
      intent: "Learn the menu's entries from the refusal",
      steps: [{ ref: "Game Over", action: "setValue", args: ["Load Game"] }],
      expect: [{ ref: "Game Over", refused: "No item" }],
    },
  ],
});
