import { defineBehaviors } from "@/lib/behaviors/define";

// Kbd is static markup (decision Q4): a render check.
export default defineBehaviors({
  item: "kbd",
  behaviors: [
    {
      id: "renders",
      title: "Renders the Konami keys",
      intent: "See the eight arrow keys and the IDDQD key",
      steps: [],
      expect: [
        { dom: { selector: "[data-slot='kbd-group']", count: 2 } },
        { dom: { selector: "[data-slot='kbd']", count: 9 } },
      ],
    },
    {
      id: "cheat-code",
      title: "IDDQD key is readable",
      intent: "Read the cheat code key's text",
      steps: [],
      expect: [{ dom: { selector: "kbd", text: "IDDQD" } }],
    },
  ],
});
