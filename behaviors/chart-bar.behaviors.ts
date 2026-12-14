import { chartBehaviors, desktopMobileChart } from "./shared/chart";

// Runs on the Multiple Bar Chart page (preview name chart-bar).
export default chartBehaviors({
  ...desktopMobileChart(),
  item: "chart-bar",
  highlightByIndex: 1,
  highlightByLabel: "April",
  unknownPoint: "Sepia",
});
