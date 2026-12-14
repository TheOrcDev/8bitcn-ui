import { defineBehaviors } from "@/lib/behaviors/define";

export interface ChartPoint {
  label: string;
  [series: string]: number | string;
}

export interface ChartSeries {
  key: string;
  label: string;
}

interface ChartBehaviorOptions {
  highlightByIndex: number;
  highlightByLabel: string;
  item: string;
  points: ChartPoint[];
  series: ChartSeries[];
  unknownPoint: number | string;
}

export function desktopMobileChart(): {
  points: ChartPoint[];
  series: ChartSeries[];
} {
  return {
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
  };
}

function tooltipFor(point: ChartPoint, series: ChartSeries[]) {
  const values = series.map((s) => `${s.label} ${point[s.key]}`).join(", ");
  return `${point.label}: ${values}`;
}

// The chart is a read-only primitive (components/ui/8bit/primitives/chart.ts):
// series and points are in the snapshot, and `highlight` holds the recharts
// tooltip open on one point.
export function chartBehaviors({
  highlightByIndex,
  highlightByLabel,
  item,
  points,
  series,
  unknownPoint,
}: ChartBehaviorOptions) {
  const byIndex = points[highlightByIndex];
  const labelIndex = points.findIndex((p) => p.label === highlightByLabel);
  const byLabel = points[labelIndex];
  if (!(byIndex && byLabel)) {
    throw new Error(`chartBehaviors(${item}): highlight point not found`);
  }
  const primaryKey = series[0].key;

  return defineBehaviors({
    item,
    behaviors: [
      {
        id: "read-data",
        title: "Read the plotted data",
        intent: "See every series and point the chart draws",
        steps: [],
        expect: [
          {
            ref: "chart",
            state: { highlighted: null, points, series },
          },
        ],
      },
      {
        id: `highlight-${byIndex.label.toLowerCase()}`,
        title: `Show ${byIndex.label} in the tooltip`,
        intent: `Highlight point ${highlightByIndex} and read its tooltip`,
        steps: [
          { ref: "chart", action: "highlight", args: [highlightByIndex] },
        ],
        expect: [
          {
            ref: "chart",
            state: {
              highlighted: highlightByIndex,
              tooltip: tooltipFor(byIndex, series),
            },
          },
          {
            dom: {
              selector: ".recharts-tooltip-wrapper",
              text: String(byIndex[primaryKey]),
            },
          },
          {
            change: {
              key: "highlighted",
              source: "agent",
              value: highlightByIndex,
            },
          },
        ],
      },
      {
        id: `highlight-${byLabel.label.toLowerCase()}`,
        title: `Show ${byLabel.label} by its label`,
        intent: "Highlight a point by its month name",
        steps: [{ ref: "chart", action: "highlight", args: [byLabel.label] }],
        expect: [
          {
            ref: "chart",
            state: {
              highlighted: labelIndex,
              tooltip: tooltipFor(byLabel, series),
            },
          },
          {
            dom: {
              selector: ".recharts-tooltip-wrapper",
              text: String(byLabel[primaryKey]),
            },
          },
        ],
      },
      {
        id: "refuse-unknown-point",
        title: "Unknown point is refused",
        intent: "Highlighting a point the chart doesn't have changes nothing",
        steps: [{ ref: "chart", action: "highlight", args: [unknownPoint] }],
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
}
