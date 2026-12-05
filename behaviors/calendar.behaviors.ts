import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "calendar",
  behaviors: [
    {
      id: "show-month",
      title: "Show October 2026",
      intent: "Turn the calendar to a month",
      steps: [{ ref: "Quest date", action: "setMonth", args: ["2026-10"] }],
      expect: [
        { ref: "Quest date", state: { month: "2026-10" } },
        {
          dom: {
            selector: "[data-slot='calendar-heading']",
            text: "October 2026",
          },
        },
      ],
    },
    {
      id: "pick",
      title: "Pick October 16",
      intent: "Choose a date",
      inputs: { date: { type: "string", default: "2026-10-16" } },
      steps: [{ ref: "Quest date", action: "setValue", args: ["{{date}}"] }],
      expect: [
        { ref: "Quest date", state: { value: "2026-10-16" } },
        {
          dom: {
            selector:
              "[data-slot='calendar-day'][data-value='2026-10-16'][data-selected]",
          },
        },
        { change: { key: "value", ref: "Quest date", value: "2026-10-16" } },
      ],
    },
    {
      id: "next",
      title: "Go to the next month",
      intent: "Turn one month forward",
      steps: [{ ref: "Quest date", action: "next" }],
      expect: [
        { ref: "Quest date", state: { month: "2026-11" } },
        {
          dom: {
            selector: "[data-slot='calendar-heading']",
            text: "November 2026",
          },
        },
      ],
    },
    {
      id: "previous",
      title: "Go back a month",
      intent: "Turn one month back",
      steps: [{ ref: "Quest date", action: "previous" }],
      expect: [
        { ref: "Quest date", state: { month: "2026-10", value: "2026-10-16" } },
      ],
    },
    {
      id: "range",
      title: "Pick October 19 to 23",
      intent: "Choose a start and an end date",
      previewTitle: "Calendar range",
      steps: [
        {
          ref: "Raid window",
          action: "setValue",
          args: [["2026-10-19", "2026-10-23"]],
        },
      ],
      expect: [
        { ref: "Raid window", state: { value: ["2026-10-19", "2026-10-23"] } },
        {
          dom: {
            selector:
              "[data-slot='calendar-day'][data-value='2026-10-19'][data-range-start]",
          },
        },
        {
          dom: {
            selector:
              "[data-slot='calendar-day'][data-value='2026-10-23'][data-range-end]",
          },
        },
      ],
    },
    {
      id: "disabled-date",
      title: "Weekends can't be picked",
      intent: "Learn that a range over a weekend is refused",
      previewTitle: "Calendar range",
      steps: [
        {
          ref: "Raid window",
          action: "setValue",
          args: [["2026-10-23", "2026-10-26"]],
        },
      ],
      expect: [
        { ref: "Raid window", refused: "didn't take" },
        { ref: "Raid window", state: { value: ["2026-10-19", "2026-10-23"] } },
        {
          dom: {
            selector:
              "[data-slot='calendar-day'][data-value='2026-10-24'][data-unavailable]",
          },
        },
      ],
    },
  ],
});
