import { defineBehaviors } from "@/lib/behaviors/define";

// Item is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "item",
  behaviors: [
    {
      id: "renders",
      title: "Renders three shop items",
      intent: "See the Sword, Shield and Bow items in one list",
      steps: [],
      expect: [
        { dom: { selector: "[data-slot='item-group']", role: "list" } },
        { dom: { selector: "[data-slot='item']", count: 3 } },
        { dom: { selector: "[data-slot='item-title']", text: "Sword" } },
      ],
    },
    {
      id: "separators",
      title: "Separators between items",
      intent: "See a line between each pair of items",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='item-group'] [data-slot='separator']",
            count: 2,
          },
        },
      ],
    },
  ],
});
