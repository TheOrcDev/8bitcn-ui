import { defineBehaviors } from "@/lib/behaviors/define";

const MESSAGE = "8bitcn is an awesome project!";

// Toasts render in a region outside the preview, so the checks read the region
// through the bridge. It's labelled by the toast's title while it holds one
// toast, and "Notifications" once they stack. A paused region holds its toasts
// until the page reloads, so pause goes last.
export default defineBehaviors({
  item: "toast",
  behaviors: [
    {
      id: "show",
      title: "Show a toast",
      intent: "Press Show Toast and read the message it pops up",
      steps: [{ ref: "Show Toast", action: "press" }],
      expect: [
        {
          ref: MESSAGE,
          state: { component: "toast", label: MESSAGE, text: [MESSAGE] },
        },
      ],
    },
    {
      id: "pause",
      title: "Hold the toasts",
      intent:
        "Stack two more toasts and pause them, so they stay up past their four seconds while you read them",
      steps: [
        { ref: "Show Toast", action: "press" },
        { ref: "Show Toast", action: "press" },
        { ref: "Notifications", action: "pause" },
      ],
      expect: [
        {
          ref: "Notifications",
          state: { component: "toast", label: "Notifications" },
        },
      ],
    },
  ],
});
