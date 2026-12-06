import { defineBehaviors } from "@/lib/behaviors/define";

// Its calls to action are links (Button asChild + next/link): pressing one
// would navigate away from the docs page mid-run, so the behaviors check that
// the bridge offers "press" and that the link points where it should.
export default defineBehaviors({
  item: "game-cta1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the boss fight",
      intent: "See the headline, the boss and the power-up",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Face the Final Boss" } },
        { dom: { selector: "[data-slot='badge']", text: "THE PROBLEM" } },
        { dom: { selector: "[data-slot='badge']", text: "THE POWER-UP" } },
        { dom: { text: "The Boss" } },
        { dom: { text: "Your Weapon" } },
      ],
    },
    {
      id: "equip",
      title: "EQUIP POWER-UP is a link",
      intent: "Find where the call to action leads before following it",
      steps: [],
      expect: [
        { ref: "EQUIP POWER-UP", state: { actions: ["press"] } },
        {
          dom: {
            selector: "a[href='/docs']",
            role: "link",
            name: "EQUIP POWER-UP",
          },
        },
      ],
    },
  ],
});
