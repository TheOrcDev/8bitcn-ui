import { defineBehaviors } from "@/lib/behaviors/define";

// Its calls to action are links (Button asChild + next/link): pressing one
// would navigate away from the docs page mid-run, so the behaviors check that
// the bridge offers "press" and that the link points where it should.
export default defineBehaviors({
  item: "not-found3",
  behaviors: [
    {
      id: "renders",
      title: "Renders the 404 page",
      intent: "See the badge, the 404, the picture and the message",
      steps: [],
      expect: [
        { dom: { selector: "[data-slot='badge']", text: "CURSED ROUTE" } },
        { dom: { text: "404" } },
        { dom: { role: "img", name: "404" } },
        {
          dom: {
            role: "heading",
            name: "This page should have stayed buried",
          },
        },
      ],
    },
    {
      id: "links",
      title: "Return Home and Browse Blocks are links",
      intent: "Find both ways out before following one",
      steps: [],
      expect: [
        { ref: "Return Home", state: { actions: ["press"] } },
        { ref: "Browse Blocks", state: { actions: ["press"] } },
        { dom: { selector: "a[href='/']", role: "link", name: "Return Home" } },
        {
          dom: {
            selector: "a[href='/docs/blocks']",
            role: "link",
            name: "Browse Blocks",
          },
        },
      ],
    },
  ],
});
