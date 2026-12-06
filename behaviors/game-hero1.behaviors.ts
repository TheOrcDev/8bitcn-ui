import { defineBehaviors } from "@/lib/behaviors/define";

// Its calls to action are links (Button asChild + next/link): pressing one
// would navigate away from the docs page mid-run, so the behaviors check that
// the bridge offers "press" and that the link points where it should.
export default defineBehaviors({
  item: "game-hero1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the launch hero",
      intent: "See the headline, the version badge and the description",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "LAUNCH SEQUENCE INITIATED" } },
        { dom: { selector: "[data-slot='badge']", text: "Now Live" } },
        { dom: { text: "Ship it before the competition respawns" } },
      ],
    },
    {
      id: "read-xp",
      title: "Read the XP bar",
      intent: "Read how close the next level is",
      steps: [],
      expect: [{ ref: "XP to Next Level", state: { value: 72 } }],
    },
    {
      id: "links",
      title: "DEPLOY NOW and VIEW ARSENAL are links",
      intent: "Find where each call to action leads before following it",
      steps: [],
      expect: [
        { ref: "DEPLOY NOW", state: { actions: ["press"] } },
        { ref: "VIEW ARSENAL", state: { actions: ["press"] } },
        {
          dom: {
            selector: "a[href='/docs']",
            role: "link",
            name: "DEPLOY NOW",
          },
        },
        {
          dom: {
            selector: "a[href='/v2']",
            role: "link",
            name: "VIEW ARSENAL",
          },
        },
      ],
    },
  ],
});
