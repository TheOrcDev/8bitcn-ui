import { defineBehaviors } from "@/lib/behaviors/define";

// The Step Area Chart hides the tooltip label, so the DOM check reads the value. The chart is a read-only primitive
// (components/ui/8bit/primitives/chart.ts): series and points are in the
// snapshot, and `highlight` holds the recharts tooltip open on one point.
export default defineBehaviors({
  item: "chart-area-step",
  behaviors: [
    {
      id: "read-data",
      title: "Read the plotted data",
      intent: "See every series and point the chart draws",
      steps: [],
      expect: [
        {
          ref: "chart",
          state: {
            highlighted: null,
            points: [
              { label: "January", desktop: 99 },
              { label: "February", desktop: 204 },
              { label: "March", desktop: 180 },
              { label: "April", desktop: 120 },
              { label: "May", desktop: 180 },
              { label: "June", desktop: 42 },
            ],
            series: [{ key: "desktop", label: "Desktop" }],
          },
        },
      ],
    },
    {
      id: "highlight-february",
      title: "Show February in the tooltip",
      intent: "Highlight point 1 and read its tooltip",
      steps: [{ ref: "chart", action: "highlight", args: [1] }],
      expect: [
        {
          ref: "chart",
          state: { highlighted: 1, tooltip: "February: Desktop 204" },
        },
        {
          dom: {
            selector: ".recharts-tooltip-wrapper",
            text: "204",
          },
        },
        { change: { key: "highlighted", source: "agent", value: 1 } },
      ],
    },
    {
      id: "highlight-may",
      title: "Show May by its label",
      intent: "Highlight a point by its month name",
      steps: [{ ref: "chart", action: "highlight", args: ["May"] }],
      expect: [
        {
          ref: "chart",
          state: { highlighted: 4, tooltip: "May: Desktop 180" },
        },
        {
          dom: {
            selector: ".recharts-tooltip-wrapper",
            text: "180",
          },
        },
      ],
    },
    {
      id: "refuse-unknown-point",
      title: "Unknown point is refused",
      intent: "Highlighting a point the chart doesn't have changes nothing",
      steps: [{ ref: "chart", action: "highlight", args: ["July"] }],
      expect: [{ ref: "chart", refused: "No point" }],
    },
    {
      id: "clear",
      title: "Hide the tooltip",
      intent: "Clear the highlight so the tooltip follows the pointer again",
      steps: [{ ref: "chart", action: "clear", args: [] }],
      expect: [{ ref: "chart", state: { highlighted: null, tooltip: null } }],
    },
  ],
});
