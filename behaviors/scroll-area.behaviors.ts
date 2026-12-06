import { defineBehaviors } from "@/lib/behaviors/define";

// Scroll Area has no agent actions (UI SDK gives it none): the browser does
// the scrolling. A render check, as for static items (decision Q4).
export default defineBehaviors({
  item: "scroll-area",
  behaviors: [
    {
      id: "region",
      title: "Shows a named scroll region",
      intent: "The viewport is a region named Jokester story",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='scroll-area-viewport']",
            role: "region",
            name: "Jokester story",
          },
        },
      ],
    },
    {
      id: "content",
      title: "Holds the story, taller than the view",
      intent: "The content renders and overflows, so the area scrolls",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='scroll-area-content']",
            text: "Jokester began sneaking into the castle",
          },
        },
        { dom: { selector: "[data-slot='scroll-area'][data-overflow-y]" } },
      ],
    },
  ],
});
