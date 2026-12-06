import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "date-picker",
  behaviors: [
    {
      id: "open",
      title: "Open the calendar",
      intent: "See the dates to choose from",
      // The 8-bit trigger button shares the "Launch date" label; setOpen is
      // the date picker's own action.
      steps: [{ ref: "Launch date", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Launch date", state: { component: "date-picker", open: true } },
        { dom: { selector: "[data-slot='date-picker-content'][data-open]" } },
      ],
    },
    {
      id: "pick",
      title: "Pick October 16, 2026",
      intent: "Choose a date and see it on the button",
      inputs: { date: { type: "string", default: "2026-10-16" } },
      steps: [{ ref: "Launch date", action: "setValue", args: ["{{date}}"] }],
      expect: [
        {
          ref: "Launch date",
          state: { component: "date-picker", value: "2026-10-16" },
        },
        {
          dom: {
            selector: "[data-slot='date-picker-trigger']",
            text: "October 16th, 2026",
          },
        },
        { change: { key: "value", ref: "Launch date", value: "2026-10-16" } },
      ],
    },
    {
      id: "close",
      title: "Close the calendar",
      intent: "Put the calendar away and keep the date",
      steps: [{ ref: "Launch date", action: "setOpen", args: [false] }],
      expect: [
        {
          ref: "Launch date",
          state: { component: "date-picker", open: false, value: "2026-10-16" },
        },
        {
          dom: {
            selector: "[data-slot='date-picker-trigger']",
            text: "October 16th, 2026",
          },
        },
      ],
    },
    {
      id: "clear",
      title: "Clear the date",
      intent: "Go back to no date",
      steps: [{ ref: "Launch date", action: "clear" }],
      expect: [
        {
          ref: "Launch date",
          state: { component: "date-picker", value: null },
        },
        {
          dom: {
            selector: "[data-slot='date-picker-trigger']",
            text: "Pick a date",
          },
        },
      ],
    },
  ],
});
