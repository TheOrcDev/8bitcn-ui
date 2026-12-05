import { defineBehaviors } from "@/lib/behaviors/define";

const SIDES = "Sheet sides";

// Typing a name in the sheet waits for Input on UI SDK (B1).
export default defineBehaviors({
  item: "sheet",
  behaviors: [
    {
      id: "open",
      title: "Open the sheet",
      intent: "Open the Edit profile sheet and read it",
      steps: [{ ref: "Open", action: "setOpen", args: [true] }],
      expect: [
        { ref: "drawer", state: { open: true, label: "Edit profile" } },
        { dom: { role: "dialog", text: "Make changes to your profile" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "save",
      title: "Save closes the sheet",
      intent: "Press Save changes to close the sheet",
      steps: [{ ref: "Save changes", action: "press" }],
      expect: [
        // Back to the trigger's name once it has slid out.
        { ref: "Open", state: { component: "drawer", open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "close-button",
      title: "Close with the X button",
      intent: "Open the sheet, then dismiss it with Close",
      steps: [
        { ref: "Open", action: "setOpen", args: [true] },
        { ref: "Close", action: "press" },
      ],
      expect: [{ ref: "Open", state: { component: "drawer", open: false } }],
    },
    {
      id: "top",
      title: "Open from the top",
      intent: "Open the Quest alerts sheet from the top edge",
      previewTitle: SIDES,
      steps: [{ ref: "Top", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Quest alerts", state: { open: true } },
        {
          dom: {
            selector: '[data-slot="drawer-content"][data-side="top"]',
            text: "A new quest is waiting",
          },
        },
      ],
    },
    {
      id: "right",
      title: "Open from the right",
      intent: "Close the top sheet, then open the Inventory from the right",
      previewTitle: SIDES,
      steps: [
        { ref: "Close", action: "press" },
        { ref: "Right", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "Inventory", state: { open: true } },
        {
          dom: {
            selector: '[data-slot="drawer-content"][data-side="right"]',
            text: "3 potions",
          },
        },
      ],
    },
    {
      id: "bottom",
      title: "Open from the bottom",
      intent: "Close the Inventory, then open Party chat from the bottom",
      previewTitle: SIDES,
      steps: [
        { ref: "Close", action: "press" },
        { ref: "Bottom", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "Party chat", state: { open: true } },
        {
          dom: {
            selector: '[data-slot="drawer-content"][data-side="bottom"]',
            text: "Ready when you are",
          },
        },
      ],
    },
    {
      id: "left",
      title: "Open from the left",
      intent: "Close Party chat, then open the World map from the left",
      previewTitle: SIDES,
      steps: [
        { ref: "Close", action: "press" },
        { ref: "Left", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "World map", state: { open: true } },
        {
          dom: {
            selector: '[data-slot="drawer-content"][data-side="left"]',
            text: "Pixel Forest",
          },
        },
      ],
    },
    {
      id: "close-side",
      title: "Close the left sheet",
      intent: "Dismiss the World map with Close",
      previewTitle: SIDES,
      steps: [{ ref: "Close", action: "press" }],
      expect: [
        { ref: "Left", state: { open: false, component: "drawer" } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Dialog pattern",
      intent:
        "Check focus, name and Escape against the ARIA modal dialog pattern",
      previewTitle: SIDES,
      ciOnly: true,
      // Last on the page: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "Left", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "dialog", ref: "World map" },
    },
  ],
});
