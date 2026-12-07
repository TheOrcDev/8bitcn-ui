import { chartBehaviors, DESKTOP_MOBILE_CHART } from "./shared/chart";

// Runs on the Multiple Bar Chart page (preview name chart-bar).
export default chartBehaviors({
  ...DESKTOP_MOBILE_CHART,
  item: "chart-bar",
  highlightByIndex: 1,
  highlightByLabel: "April",
  unknownPoint: "Sepia",
});
