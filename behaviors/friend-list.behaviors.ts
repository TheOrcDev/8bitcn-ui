import { defineBehaviors } from "@/lib/behaviors/define";

// Friend List: a list of friends in a Scroll Area named "Friends". UI SDK
// gives a scroll area no agent actions (the browser scrolls), so these are
// render checks plus the avatars, which the bridge reads by name.
export default defineBehaviors({
  item: "friend-list",
  behaviors: [
    {
      id: "read-friends",
      title: "Read the friends",
      intent: "See who is on the list and who is online",
      steps: [],
      expect: [
        { ref: "Freaky Knight", state: { component: "avatar" } },
        { dom: { role: "listitem", count: 7 } },
        { dom: { selector: "li", text: "Dragon Slayer" } },
        { dom: { text: "Friends (3/7)" } },
      ],
    },
    {
      id: "scroll-region",
      title: "Find the scrolling list",
      intent: "The friends sit in a named region that scrolls",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='scroll-area-viewport']",
            role: "region",
            name: "Friends",
          },
        },
        { dom: { selector: "[data-slot='scroll-area'][data-overflow-y]" } },
      ],
    },
  ],
});
