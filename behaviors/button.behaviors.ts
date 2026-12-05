import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "button",
  behaviors: [
    {
      id: "press",
      title: "Press the button",
      intent: "Press a button to run its action",
      steps: [{ ref: "Button", action: "press" }],
      expect: [
        { ref: "Button", state: { label: "Button", actions: ["press"] } },
      ],
    },
    {
      id: "icon-name",
      title: "Icon button has a name",
      intent: "Find an icon-only button by its aria-label",
      previewTitle: "Button sizes",
      steps: [{ ref: "Add item", action: "press" }],
      expect: [{ ref: "Add item", state: { actions: ["press"] } }],
    },
    {
      id: "disabled",
      title: "Disabled button refuses a press",
      intent: "Learn that a disabled button can't be pressed",
      previewTitle: "Button states",
      steps: [{ ref: "Disabled", action: "press" }],
      expect: [
        { ref: "Disabled", refused: "nothing to press" },
        { ref: "Disabled", state: { disabled: true } },
      ],
    },
    {
      id: "as-child",
      title: "asChild renders a link",
      intent: "Press a button that is a link (asChild) to follow it",
      previewTitle: "Button states",
      steps: [{ ref: "Go to installation", action: "press" }],
      expect: [
        { ref: "Go to installation", state: { actions: ["press"] } },
        { dom: { role: "link", name: "Go to installation" } },
      ],
    },
  ],
});
