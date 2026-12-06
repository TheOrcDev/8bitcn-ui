import { defineBehaviors } from "@/lib/behaviors/define";

// The accordion is named after the block's title. Each question's label also
// holds its status icon and badge ("+ How do I install components? CLEARED"),
// so steps name a question by its words.
const CHECKPOINTS = "Checkpoints";

export default defineBehaviors({
  item: "game-faq1",
  behaviors: [
    {
      id: "open",
      title: "Open How do I install components?",
      intent: "Open a checkpoint to see its answer",
      steps: [{ ref: "How do I install components?", action: "open" }],
      expect: [
        { ref: CHECKPOINTS, state: { value: ["checkpoint-1"] } },
        { change: { key: "value", value: ["checkpoint-1"], source: "agent" } },
      ],
    },
    {
      id: "read-answer",
      title: "Read the answer",
      intent: "Read the open checkpoint's answer",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-open]",
            text: "Use the shadcn CLI",
          },
        },
      ],
    },
    {
      id: "close",
      title: "Close it again",
      intent: "Close the answer so every checkpoint is closed",
      steps: [{ ref: "How do I install components?", action: "close" }],
      expect: [{ ref: CHECKPOINTS, state: { value: [] } }],
    },
    {
      id: "open-locked",
      title: "Open a locked checkpoint",
      intent: "Locked checkpoints are dimmed but still answer",
      steps: [{ ref: "When is the icon pack coming?", action: "open" }],
      expect: [
        { ref: CHECKPOINTS, state: { value: ["checkpoint-5"] } },
        { dom: { selector: "[data-open]", text: "pixel icon library" } },
      ],
    },
    {
      id: "pattern",
      title: "Accordion pattern",
      intent:
        "Check headings, buttons, aria-expanded and Enter/Space against the ARIA accordion pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "accordion", ref: CHECKPOINTS },
    },
  ],
});
