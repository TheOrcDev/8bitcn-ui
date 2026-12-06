import { defineBehaviors } from "@/lib/behaviors/define";

// The accordion is named after the block's title.
const FAQ = "Frequently Asked Questions";

export default defineBehaviors({
  item: "faq1",
  behaviors: [
    {
      id: "open",
      title: "Open Is there a free tier?",
      intent: "Open a question to see its answer",
      steps: [{ ref: "Is there a free tier?", action: "open" }],
      expect: [
        { ref: FAQ, state: { value: ["faq-1"] } },
        { change: { key: "value", value: ["faq-1"], source: "agent" } },
      ],
    },
    {
      id: "read-answer",
      title: "Read the answer",
      intent: "Read the open question's answer",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-open]",
            text: "The Squire tier is completely free",
          },
        },
      ],
    },
    {
      id: "close",
      title: "Close it again",
      intent: "Close the answer so every question is closed",
      steps: [{ ref: "Is there a free tier?", action: "close" }],
      expect: [{ ref: FAQ, state: { value: [] } }],
    },
    {
      id: "unknown",
      title: "Refuse an unknown question",
      intent: "Opening a question the FAQ doesn't have changes nothing",
      steps: [{ ref: FAQ, action: "open", args: ["Can I pet the dragon?"] }],
      expect: [
        { ref: FAQ, refused: "Can I pet the dragon?" },
        { ref: FAQ, state: { value: [] } },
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
      pattern: { name: "accordion", ref: FAQ },
    },
  ],
});
