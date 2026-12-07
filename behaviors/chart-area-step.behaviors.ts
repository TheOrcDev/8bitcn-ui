import { chartBehaviors } from "./shared/chart";

// The Step Area Chart hides the tooltip label, so the DOM check reads the value.
export default chartBehaviors({
  item: "chart-area-step",
  points: [
    { label: "January", desktop: 99 },
    { label: "February", desktop: 204 },
    { label: "March", desktop: 180 },
    { label: "April", desktop: 120 },
    { label: "May", desktop: 180 },
    { label: "June", desktop: 42 },
  ],
  series: [{ key: "desktop", label: "Desktop" }],
  highlightByIndex: 1,
  highlightByLabel: "May",
  unknownPoint: "July",
});
