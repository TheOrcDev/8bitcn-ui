import { chartBehaviors, desktopMobileChart } from "./shared/chart";

// Runs on the chart component page and the Bar Chart page, which both preview ChartExample.
export default chartBehaviors({
  ...desktopMobileChart(),
  item: "chart",
  highlightByIndex: 2,
  highlightByLabel: "June",
  unknownPoint: 9,
});
