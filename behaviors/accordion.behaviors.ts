import { defineBehaviors } from "@/lib/behaviors/define";

const SETTINGS = "8-bit Accordion with settings";

export default defineBehaviors({
  item: "accordion",
  behaviors: [
    {
      id: "open-item",
      title: "Open Is it styled?",
      intent: "Open the second question's answer",
      steps: [{ ref: "Is it styled?", action: "open" }],
      expect: [
        { ref: "FAQ", state: { value: ["item-2"] } },
        { change: { key: "value", value: ["item-2"], source: "agent" } },
      ],
    },
    {
      id: "close-item",
      title: "Close it again",
      intent: "Close the open answer so every item is closed",
      steps: [{ ref: "Is it styled?", action: "close" }],
      expect: [{ ref: "FAQ", state: { value: [] } }],
    },
    {
      id: "unknown-item",
      title: "Refuse an unknown question",
      intent: "Opening an item the accordion doesn't have changes nothing",
      steps: [{ ref: "FAQ", action: "open", args: ["Is it haunted?"] }],
      expect: [
        { ref: "FAQ", refused: "Is it haunted?" },
        { ref: "FAQ", state: { value: [] } },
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
      pattern: { name: "accordion", ref: "FAQ" },
    },
    {
      id: "open-all",
      title: "Open every settings section",
      intent: "Open all sections of a multiple accordion at once",
      previewTitle: SETTINGS,
      steps: [{ ref: "Game settings", action: "openAll" }],
      expect: [
        { ref: "Game settings", state: { value: ["sound", "graphics"] } },
      ],
    },
    {
      id: "close-all",
      title: "Close every settings section",
      intent: "Collapse all sections",
      previewTitle: SETTINGS,
      steps: [{ ref: "Game settings", action: "closeAll" }],
      expect: [{ ref: "Game settings", state: { value: [] } }],
    },
    {
      id: "reveal-field",
      title: "Turn on Music behind Sound",
      intent:
        "Reach a switch inside a closed section: the bridge opens Sound first",
      previewTitle: SETTINGS,
      steps: [{ ref: "Music", action: "setChecked", args: [true] }],
      expect: [
        { ref: "Music", state: { checked: true } },
        { ref: "Game settings", state: { value: ["sound"] } },
      ],
    },
  ],
});
