import { defineBehaviors } from "@/lib/behaviors/define";

const SIDEBAR = "8-bit Resizable with sidebar";

export default defineBehaviors({
  item: "resizable",
  behaviors: [
    {
      id: "set-layout",
      title: "Set the layout to 30 / 70",
      intent: "Give the first panel 30% and the second 70%",
      steps: [{ ref: "Divider", action: "setLayout", args: ["30,70"] }],
      expect: [
        { ref: "Divider", state: { layout: [30, 70] } },
        { change: { key: "layout", value: [30, 70], source: "agent" } },
      ],
    },
    {
      id: "collapse-fixed",
      title: "Refuse to collapse a fixed panel",
      intent: "Panel One isn't collapsible, so collapsing it changes nothing",
      steps: [{ ref: "Divider", action: "collapse", args: [0] }],
      expect: [
        { ref: "Divider", refused: "Divider" },
        { ref: "Divider", state: { layout: [30, 70] } },
      ],
    },
    {
      id: "collapse",
      title: "Collapse the Map sidebar",
      intent: "Collapse the collapsible first panel to nothing",
      previewTitle: SIDEBAR,
      steps: [{ ref: "Sidebar edge", action: "collapse", args: [0] }],
      expect: [{ ref: "Sidebar edge", state: { layout: [0, 100] } }],
    },
    {
      id: "expand",
      title: "Expand the Map sidebar",
      intent: "Bring the collapsed sidebar back to its size",
      previewTitle: SIDEBAR,
      steps: [{ ref: "Sidebar edge", action: "expand", args: [0] }],
      expect: [{ ref: "Sidebar edge", state: { layout: [30, 70] } }],
    },
  ],
});
