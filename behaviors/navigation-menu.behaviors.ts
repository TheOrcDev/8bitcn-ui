import { defineBehaviors } from "@/lib/behaviors/define";

// Panel links render through UI SDK's Button so agents can press them.
export default defineBehaviors({
  item: "navigation-menu",
  behaviors: [
    {
      id: "open",
      title: "Open a section",
      intent: "Open Getting started and read its links",
      steps: [{ ref: "Main", action: "setValue", args: ["Getting started"] }],
      expect: [
        { ref: "Main", state: { value: "getting-started" } },
        { dom: { role: "link", text: "How to install dependencies" } },
        { dom: { role: "link", text: "Building Retro Blocks" } },
        { change: { key: "value", value: "getting-started" } },
      ],
    },
    {
      id: "switch",
      title: "Switch sections",
      intent: "Move from Getting started to Components",
      steps: [{ ref: "Main", action: "setValue", args: ["Components"] }],
      expect: [
        { ref: "Main", state: { value: "components" } },
        { dom: { role: "link", text: "Scroll-area" } },
      ],
    },
    {
      id: "close",
      title: "Close the menu",
      intent: "Close the open Components panel",
      steps: [{ ref: "Main", action: "close" }],
      expect: [
        { ref: "Main", state: { value: null } },
        { change: { key: "value", value: null } },
      ],
    },
    {
      id: "follow",
      title: "Follow a link",
      intent:
        "Open Getting started and press Installation, which jumps to this page's Installation section and closes the menu",
      steps: [
        { ref: "Main", action: "setValue", args: ["Getting started"] },
        { ref: "Installation", action: "press" },
      ],
      expect: [
        { ref: "Main", state: { value: null } },
        { change: { key: "value", value: null } },
      ],
    },
  ],
});
