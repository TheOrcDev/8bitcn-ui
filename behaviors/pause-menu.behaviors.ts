import { defineBehaviors } from "@/lib/behaviors/define";

// The pause screen's three entries. Each entry is an 8bit Button; the
// game-menu primitive (components/ui/8bit/primitives/game-menu.ts) around
// them holds the entry pressed last as its value and reports it to onSelect.
export default defineBehaviors({
  item: "pause-menu",
  behaviors: [
    {
      id: "press-resume",
      title: "Press RESUME",
      intent: "Choose RESUME from the Pause Menu",
      steps: [{ ref: "RESUME", action: "press" }],
      expect: [
        { ref: "Pause Menu", state: { value: "resume" } },
        { change: { key: "value", value: "resume" } },
      ],
    },
    {
      id: "press-restart",
      title: "Press RESTART",
      intent: "Choose RESTART from the Pause Menu",
      steps: [{ ref: "RESTART", action: "press" }],
      expect: [
        { ref: "Pause Menu", state: { value: "restart" } },
        { change: { key: "value", value: "restart" } },
      ],
    },
    {
      id: "press-quit",
      title: "Press QUIT",
      intent: "Choose QUIT from the Pause Menu",
      steps: [{ ref: "QUIT", action: "press" }],
      expect: [
        { ref: "Pause Menu", state: { value: "quit" } },
        { change: { key: "value", value: "quit" } },
      ],
    },
    {
      id: "choose-by-name",
      title: "Choose RESUME by name",
      intent: "Pick an entry with setValue instead of a press",
      steps: [{ ref: "Pause Menu", action: "setValue", args: ["Resume"] }],
      expect: [{ ref: "Pause Menu", state: { value: "resume" } }],
    },
    {
      id: "refuse-unknown",
      title: "Refuse an entry the menu lacks",
      intent: "Learn the menu's entries from the refusal",
      steps: [{ ref: "Pause Menu", action: "setValue", args: ["Load Game"] }],
      expect: [{ ref: "Pause Menu", refused: "No item" }],
    },
  ],
});
