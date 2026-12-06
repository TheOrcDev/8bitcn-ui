import { defineBehaviors } from "@/lib/behaviors/define";

// Its call to action is a link (Button asChild + next/link): pressing it
// would navigate away from the docs page mid-run, so the behaviors check that
// the bridge offers "press" and that the link points where it should.
export default defineBehaviors({
  item: "not-found1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the 404 page",
      intent: "See the 404, the picture and the message",
      steps: [],
      expect: [
        { dom: { text: "404" } },
        { dom: { role: "img", name: "404" } },
        { dom: { role: "heading", name: "You made the Ogre angry!" } },
        { dom: { selector: "p", text: "This room doesn't exist." } },
      ],
    },
    {
      id: "home-link",
      title: "Return to Home Page is a link",
      intent: "Find the way back before following it",
      steps: [],
      expect: [
        { ref: "Return to Home Page", state: { actions: ["press"] } },
        {
          dom: {
            selector: "a[href='/']",
            role: "link",
            name: "Return to Home Page",
          },
        },
      ],
    },
  ],
});
