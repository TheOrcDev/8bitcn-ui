import { defineBehaviors } from "@/lib/behaviors/define";

// Filling Width and Height waits for Input on UI SDK (B1).
export default defineBehaviors({
  item: "popover",
  behaviors: [
    {
      id: "open",
      title: "Open the popover",
      intent: "Open the Dimensions popover and read it",
      steps: [{ ref: "Open popover", action: "setOpen", args: [true] }],
      expect: [
        { ref: "popover", state: { open: true } },
        { dom: { text: "Set the dimensions for the layer" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "close",
      title: "Close the popover",
      intent: "Close the Dimensions popover",
      steps: [{ ref: "Open popover", action: "setOpen", args: [false] }],
      expect: [
        { ref: "popover", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
  ],
});
