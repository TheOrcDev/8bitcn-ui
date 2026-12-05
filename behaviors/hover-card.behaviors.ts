import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "hover-card",
  behaviors: [
    {
      id: "open",
      title: "Open the card",
      intent: "Show the card a person sees when they rest on Hover",
      steps: [{ ref: "Hover", action: "setOpen", args: [true] }],
      expect: [
        { ref: "hover-card", state: { open: true } },
        { dom: { text: "For the Horde!" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "close",
      title: "Close the card",
      intent: "Hide the card again",
      steps: [{ ref: "Hover", action: "setOpen", args: [false] }],
      expect: [
        { ref: "hover-card", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
  ],
});
