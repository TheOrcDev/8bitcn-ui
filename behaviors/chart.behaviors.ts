import { defineBehaviors } from "@/lib/behaviors/define";

// Runs on the chart component page and the Bar Chart page, which both preview ChartExample. The chart is a read-only primitive
// (components/ui/8bit/primitives/chart.ts): series and points are in the
// snapshot, and `highlight` holds the recharts tooltip open on one point.
export default defineBehaviors({
  item: "chart",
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
              { label: "January", desktop: 186, mobile: 80 },
              { label: "February", desktop: 305, mobile: 200 },
              { label: "March", desktop: 237, mobile: 120 },
              { label: "April", desktop: 73, mobile: 190 },
              { label: "May", desktop: 209, mobile: 130 },
              { label: "June", desktop: 214, mobile: 140 },
            ],
            series: [
              { key: "desktop", label: "Desktop" },
              { key: "mobile", label: "Mobile" },
            ],
          },
        },
      ],
    },
    {
      id: "highlight-march",
      title: "Show March in the tooltip",
      intent: "Highlight point 2 and read its tooltip",
      steps: [{ ref: "chart", action: "highlight", args: [2] }],
      expect: [
        {
          ref: "chart",
          state: { highlighted: 2, tooltip: "March: Desktop 237, Mobile 120" },
        },
        {
          dom: {
            selector: ".recharts-tooltip-wrapper",
            text: "237",
          },
        },
        { change: { key: "highlighted", source: "agent", value: 2 } },
      ],
    },
    {
      id: "highlight-june",
      title: "Show June by its label",
      intent: "Highlight a point by its month name",
      steps: [{ ref: "chart", action: "highlight", args: ["June"] }],
      expect: [
        {
          ref: "chart",
          state: { highlighted: 5, tooltip: "June: Desktop 214, Mobile 140" },
        },
        {
          dom: {
            selector: ".recharts-tooltip-wrapper",
            text: "214",
          },
        },
      ],
    },
    {
      id: "refuse-unknown-point",
      title: "Unknown point is refused",
      intent: "Highlighting a point the chart doesn't have changes nothing",
      steps: [{ ref: "chart", action: "highlight", args: [9] }],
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
