import { defineBehaviors } from "@/lib/behaviors/define";

// Empty is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "empty",
  behaviors: [
    {
      id: "renders",
      title: "Renders the empty state",
      intent: "Read the No Characters Yet title and description",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='empty-title']",
            text: "No Characters Yet",
          },
        },
        {
          dom: {
            selector: "[data-slot='empty-description']",
            text: "Get started by creating your first character.",
          },
        },
      ],
    },
    {
      id: "actions",
      title: "Offers Create and Import",
      intent: "Find the empty state's two actions",
      steps: [],
      expect: [
        { ref: "Create Character", state: { component: "button" } },
        { ref: "Import Character", state: { component: "button" } },
      ],
    },
  ],
});
