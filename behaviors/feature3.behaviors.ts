import { defineBehaviors } from "@/lib/behaviors/define";

// The carousel is named after the block's title and loops.
const DECK = "The Adventure Awaits";

export default defineBehaviors({
  item: "feature3",
  behaviors: [
    {
      id: "renders",
      title: "Starts on the first slide",
      intent: "See the carousel on its first page",
      steps: [],
      expect: [
        { ref: DECK, state: { page: 1 } },
        { dom: { text: "Choose Your Class" } },
      ],
    },
    {
      id: "next",
      title: "Show the next slide",
      intent: "Page from slide 1 to slide 2",
      steps: [{ ref: DECK, action: "next" }],
      expect: [
        { ref: DECK, state: { page: 2 } },
        { change: { key: "page", value: 2, source: "agent" } },
      ],
    },
    {
      id: "previous",
      title: "Show the previous slide",
      intent: "Page back from slide 2 to slide 1",
      steps: [{ ref: DECK, action: "previous" }],
      expect: [{ ref: DECK, state: { page: 1 } }],
    },
    {
      id: "wrap",
      title: "Previous on slide 1 wraps to the last",
      intent:
        "The carousel loops, so going back from the first slide shows the last",
      steps: [{ ref: DECK, action: "previous" }],
      expect: [{ ref: DECK, state: { page: 5 } }],
    },
    {
      id: "go-to",
      title: "Go to slide 3",
      intent: "Jump straight to a slide by its number",
      steps: [{ ref: DECK, action: "setPage", args: [3] }],
      expect: [
        { ref: DECK, state: { page: 3 } },
        { change: { key: "page", value: 3, source: "agent" } },
      ],
    },
  ],
});
