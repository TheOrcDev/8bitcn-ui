import { defineBehaviors } from "@/lib/behaviors/define";

// Its calls to action are links (Button asChild + next/link): pressing one
// would navigate away from the docs page mid-run, so the behaviors check that
// the bridge offers "press" and that the link points where it should.
export default defineBehaviors({
  item: "game-hero2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the milestone hero",
      intent: "See the level badge, the headline and the milestones",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "YOUR JOURNEY SO FAR" } },
        { dom: { selector: "[data-slot='badge']", text: "LEVEL 25" } },
        { dom: { selector: "[data-slot='badge']", text: "Lv 99" } },
        { dom: { text: "XP Progress" } },
      ],
    },
    {
      id: "read-xp",
      title: "Read the milestone bar",
      intent: "Read how far along the journey is",
      steps: [],
      expect: [{ ref: "Milestone progress", state: { value: 62 } }],
    },
    {
      id: "links",
      title: "KEEP BUILDING and VIEW SKILLS are links",
      intent: "Find where each call to action leads before following it",
      steps: [],
      expect: [
        { ref: "KEEP BUILDING", state: { actions: ["press"] } },
        { ref: "VIEW SKILLS", state: { actions: ["press"] } },
        {
          dom: {
            selector: "a[href='/docs']",
            role: "link",
            name: "KEEP BUILDING",
          },
        },
        {
          dom: { selector: "a[href='/v2']", role: "link", name: "VIEW SKILLS" },
        },
      ],
    },
  ],
});
