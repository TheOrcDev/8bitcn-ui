import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "tooltip",
  behaviors: [
    {
      id: "show",
      title: "Show the tooltip",
      intent: "Show the tip a person sees when they rest on Hover",
      // "tooltip": UI SDK wakes a tooltip on first hover or focus, so before
      // that the snapshot lists only the Hover button. The bridge finds it by kind.
      steps: [{ ref: "tooltip", action: "setOpen", args: [true] }],
      expect: [
        { ref: "tooltip", state: { open: true, text: ["Add to library"] } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "hide",
      title: "Hide the tooltip",
      intent: "Hide the tip again",
      steps: [{ ref: "Hover", action: "setOpen", args: [false] }],
      expect: [
        // A closed tooltip leaves the snapshot until it wakes again.
        { ref: "tooltip", absent: true },
        { change: { key: "open", value: false } },
      ],
    },
  ],
});
