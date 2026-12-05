import { defineBehaviors } from "@/lib/behaviors/define";

// Save Slots: each slot is a UI SDK Button named "Save slot 2: Dragon's Lair"
// (or "Empty save slot 3"); pressing it selects it. LOAD, DELETE and SAVE are
// 8bit Buttons named after their slot. DELETE carries data-agent-confirm, so
// an agent must ask a person. The "Save slots in play" preview wires every
// action to state and reports it in a status line.
const PLAY = "Save slots in play";

export default defineBehaviors({
  item: "save-slots",
  behaviors: [
    {
      id: "read",
      title: "Read the save files",
      intent: "See which slots hold a save",
      steps: [],
      expect: [
        { dom: { selector: "[data-save-slot]", count: 5 } },
        { dom: { text: "3 of 5 slots used" } },
      ],
    },
    {
      id: "select-slot-2",
      title: "Select slot 2",
      intent: "Pick the Dragon's Lair save",
      previewTitle: PLAY,
      steps: [{ ref: "Dragon's Lair", action: "press" }],
      expect: [
        {
          dom: {
            selector: "[data-save-slot][aria-pressed='true']",
            name: "Save slot 2: Dragon's Lair",
          },
        },
        { dom: { role: "status", text: "Selected Dragon's Lair." } },
      ],
    },
    {
      id: "load",
      title: "Load slot 2",
      intent: "Load the selected save",
      previewTitle: PLAY,
      steps: [{ ref: "Load save from slot 2", action: "press" }],
      expect: [{ dom: { role: "status", text: "Loaded Dragon's Lair." } }],
    },
    {
      id: "delete",
      title: "Delete slot 2",
      intent: "Erase a save for good, which only a person may confirm",
      previewTitle: PLAY,
      needsPerson: true,
      steps: [{ ref: "Delete save from slot 2", action: "press" }],
      expect: [{ dom: { role: "status", text: "Deleted Dragon's Lair." } }],
    },
    {
      id: "save-empty",
      title: "Save to empty slot 3",
      intent: "Write a new save into an empty slot",
      previewTitle: PLAY,
      steps: [{ ref: "Save to slot 3", action: "press" }],
      expect: [
        { dom: { role: "status", text: "Saved Haunted Forest." } },
        {
          dom: {
            selector: "[data-save-slot]",
            name: "Save slot 3: Haunted Forest",
          },
        },
        { dom: { text: "4 of 4 slots used" } },
      ],
    },
  ],
});
