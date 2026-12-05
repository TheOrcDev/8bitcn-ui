import { defineBehaviors } from "@/lib/behaviors/define";

// Card is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "card",
  behaviors: [
    {
      id: "renders",
      title: "Renders the Create project card",
      intent: "See the card with its title and actions",
      steps: [],
      expect: [
        { dom: { selector: "[data-slot='card']", text: "Create project" } },
        { dom: { selector: "[data-slot='card-footer']", text: "Create" } },
      ],
    },
    {
      id: "named-fields",
      title: "Card fields are named",
      intent: "Find the Framework select inside the card by its label",
      steps: [],
      expect: [{ ref: "Framework", state: { component: "select" } }],
    },
  ],
});
