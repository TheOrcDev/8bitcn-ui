import { defineBehaviors } from "@/lib/behaviors/define";

// Separator is decorative by default (role "none"), so the bridge doesn't list
// it: a DOM render check on its orientation instead.
export default defineBehaviors({
  item: "separator",
  behaviors: [
    {
      id: "horizontal",
      title: "Horizontal line under the heading",
      intent: "See the horizontal separator between the heading and the links",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='separator'][data-orientation='horizontal']",
          },
        },
      ],
    },
    {
      id: "vertical",
      title: "Vertical lines between the links",
      intent: "See a vertical separator between Blog, Docs and Source",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='separator'][data-orientation='vertical']",
            count: 2,
          },
        },
      ],
    },
  ],
});
