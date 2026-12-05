import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "sidebar",
  behaviors: [
    {
      id: "collapse",
      title: "Collapse the sidebar",
      intent: "Shrink the sidebar to its icons",
      steps: [{ ref: "Lore sidebar", action: "setOpen", args: [false] }],
      expect: [
        { ref: "Lore sidebar", state: { open: false } },
        { change: { key: "open", ref: "Lore sidebar", value: false } },
        { dom: { selector: "[data-state='collapsed'][data-collapsible]" } },
      ],
    },
    {
      id: "expand",
      title: "Expand the sidebar",
      intent: "Show the sidebar's labels again",
      steps: [{ ref: "Lore sidebar", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Lore sidebar", state: { open: true } },
        { dom: { selector: "[data-state='expanded'][data-side]" } },
      ],
    },
    {
      id: "open-group",
      title: "Open the Weapons group",
      intent: "Show the entries inside a nav group",
      steps: [{ ref: "Weapons", action: "setOpen", args: [true] }],
      expect: [{ ref: "Weapons", state: { open: true } }],
    },
    {
      id: "press-entry",
      title: "Press Ironfang",
      intent: "Go to a nav entry; it becomes the active one",
      inputs: { entry: { type: "string", default: "Ironfang" } },
      steps: [{ ref: "Lore sidebar", action: "press", args: ["{{entry}}"] }],
      expect: [
        { ref: "Lore sidebar", state: { value: "{{entry}}" } },
        { dom: { selector: "[aria-current='page']", text: "{{entry}}" } },
      ],
    },
    {
      id: "unknown-entry",
      title: "Refuse an entry that isn't there",
      intent: "Learn which nav entries the sidebar has",
      steps: [{ ref: "Lore sidebar", action: "setValue", args: ["Excalibur"] }],
      expect: [{ ref: "Lore sidebar", refused: 'No item "Excalibur"' }],
    },
  ],
});
