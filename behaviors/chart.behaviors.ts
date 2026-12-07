import { chartBehaviors, DESKTOP_MOBILE_CHART } from "./shared/chart";

// Runs on the chart component page and the Bar Chart page, which both preview ChartExample.
export default chartBehaviors({
  ...DESKTOP_MOBILE_CHART,
  item: "chart",
  highlightByIndex: 2,
  highlightByLabel: "June",
  unknownPoint: 9,
});
