import { defineBehaviors } from "@/lib/behaviors/define";

// Quest Log: an 8bit Accordion named "Quest Log" (UI SDK accordion: open,
// close, toggle, openAll, closeAll) inside a Scroll Area. Each quest is an
// item named by its trigger: title, short description and status.
export default defineBehaviors({
  item: "quest-log",
  behaviors: [
    {
      id: "open-quest",
      title: "Open Defeat the Goblin King",
      intent: "Open a quest to see its details",
      steps: [{ ref: "Defeat the Goblin King", action: "open" }],
      expect: [
        { ref: "Quest Log", state: { value: ["quest-1"] } },
        { change: { key: "value", value: ["quest-1"], source: "agent" } },
      ],
    },
    {
      id: "read-objectives",
      title: "Read the quest's objectives",
      intent: "Read the open quest's full description",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='accordion-item'][data-open]",
            text: "Travel to the Dark Forest and defeat him",
          },
        },
      ],
    },
    {
      id: "close-quest",
      title: "Close the quest",
      intent: "Fold the quest back up",
      steps: [{ ref: "Defeat the Goblin King", action: "close" }],
      expect: [{ ref: "Quest Log", state: { value: [] } }],
    },
    {
      id: "refuse-unknown",
      title: "Refuse a quest not in the log",
      intent: "Learn the quests from the refusal",
      steps: [{ ref: "Quest Log", action: "open", args: ["Slay the Lich"] }],
      expect: [
        { ref: "Quest Log", refused: "Slay the Lich" },
        { ref: "Quest Log", state: { value: [] } },
      ],
    },
  ],
});
