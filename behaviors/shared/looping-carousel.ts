import { defineBehaviors } from "@/lib/behaviors/define";

interface LoopingCarouselOptions {
  deck: string;
  firstSlideText: string;
  item: string;
}

// The carousel is named after the block's title and loops across 5 slides.
export function loopingCarouselBehaviors({
  deck,
  firstSlideText,
  item,
}: LoopingCarouselOptions) {
  return defineBehaviors({
    item,
    behaviors: [
      {
        id: "renders",
        title: "Starts on the first slide",
        intent: "See the carousel on its first page",
        steps: [],
        expect: [
          { ref: deck, state: { page: 1 } },
          { dom: { text: firstSlideText } },
        ],
      },
      {
        id: "next",
        title: "Show the next slide",
        intent: "Page from slide 1 to slide 2",
        steps: [{ ref: deck, action: "next" }],
        expect: [
          { ref: deck, state: { page: 2 } },
          { change: { key: "page", value: 2, source: "agent" } },
        ],
      },
      {
        id: "previous",
        title: "Show the previous slide",
        intent: "Page back from slide 2 to slide 1",
        steps: [{ ref: deck, action: "previous" }],
        expect: [{ ref: deck, state: { page: 1 } }],
      },
      {
        id: "wrap",
        title: "Previous on slide 1 wraps to the last",
        intent:
          "The carousel loops, so going back from the first slide shows the last",
        steps: [{ ref: deck, action: "previous" }],
        expect: [{ ref: deck, state: { page: 5 } }],
      },
      {
        id: "go-to",
        title: "Go to slide 3",
        intent: "Jump straight to a slide by its number",
        steps: [{ ref: deck, action: "setPage", args: [3] }],
        expect: [
          { ref: deck, state: { page: 3 } },
          { change: { key: "page", value: 3, source: "agent" } },
        ],
      },
    ],
  });
}
