import { defineBehaviors } from "@/lib/behaviors/define";

// Alert is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "alert",
  behaviors: [
    {
      id: "renders",
      title: "Renders the Heads up alert",
      intent: "Read the alert's title and description",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='alert']",
            role: "alert",
            text: "Heads up!",
          },
        },
        {
          dom: {
            selector: "[data-slot='alert-description']",
            text: "You can add components to your app using the cli.",
          },
        },
      ],
    },
  ],
});
