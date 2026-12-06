import { defineBehaviors } from "@/lib/behaviors/define";

const QUESTION = "Can I use this in my project?";

export default defineBehaviors({
  item: "collapsible",
  behaviors: [
    {
      id: "expand",
      title: "Expand the answer",
      intent: "Open the collapsible to show its answer",
      steps: [{ ref: QUESTION, action: "setOpen", args: [true] }],
      expect: [
        { ref: QUESTION, state: { open: true } },
        { change: { key: "open", value: true, source: "agent" } },
      ],
    },
    {
      id: "read-answer",
      title: "Read the revealed answer",
      intent: "The open panel shows its text",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='collapsible-panel']",
            text: "Free to use for personal and commercial projects",
          },
        },
      ],
    },
    {
      id: "collapse",
      title: "Collapse it again",
      intent: "Close the collapsible; its panel leaves the page",
      steps: [{ ref: QUESTION, action: "setOpen", args: [false] }],
      expect: [
        { ref: QUESTION, state: { open: false } },
        {
          dom: {
            selector:
              "[data-slot='collapsible-trigger'][aria-expanded='false']",
            name: QUESTION,
          },
        },
      ],
    },
    {
      id: "pattern",
      title: "Disclosure pattern",
      intent:
        "Check the button, aria-expanded, aria-controls and Enter/Space against the ARIA disclosure pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "disclosure", ref: QUESTION },
    },
  ],
});
