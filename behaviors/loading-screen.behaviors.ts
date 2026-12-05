import { defineBehaviors } from "@/lib/behaviors/define";

// Loading Screen: its bar is a read-only UI SDK Progress named after the
// screen's title. "Quick loading screen" fills in one second, so its run
// can wait for 100 within the runner's 1.5 s expectation window.
export default defineBehaviors({
  item: "loading-screen",
  behaviors: [
    {
      id: "read",
      title: "Read the loading bar",
      intent: "See the loading progress and its range",
      steps: [],
      expect: [
        { ref: "LOADING", state: { min: 0, max: 100 } },
        { dom: { role: "heading", name: "LOADING" } },
      ],
    },
    {
      id: "reaches-100",
      title: "Wait for 100%",
      intent: "Wait until the level has loaded",
      previewTitle: "Quick loading screen",
      steps: [],
      expect: [
        { ref: "NEXT LEVEL", state: { value: 100, max: 100 } },
        { dom: { text: "100%" } },
        { dom: { text: "Save before the boss door" } },
      ],
    },
  ],
});
