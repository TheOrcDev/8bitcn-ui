import { defineBehaviors } from "@/lib/behaviors/define";

const AUTOPLAY = "8-bit Carousel autoplay";

export default defineBehaviors({
  item: "carousel",
  behaviors: [
    {
      id: "previous-on-first",
      title: "Previous on the first card does nothing",
      intent:
        "Without loop there is no card before the first, so the step is refused",
      steps: [{ ref: "Card deck", action: "previous" }],
      expect: [
        { ref: "Card deck", refused: "changed nothing" },
        { ref: "Card deck", state: { page: 1 } },
      ],
    },
    {
      id: "next",
      title: "Show the next card",
      intent: "Page from card 1 to card 2",
      steps: [{ ref: "Card deck", action: "next" }],
      expect: [
        { ref: "Card deck", state: { page: 2 } },
        { change: { key: "page", value: 2, source: "agent" } },
      ],
    },
    {
      id: "previous",
      title: "Show the previous card",
      intent: "Page back from card 2 to card 1",
      steps: [{ ref: "Card deck", action: "previous" }],
      expect: [{ ref: "Card deck", state: { page: 1 } }],
    },
    {
      id: "slide-3",
      title: "Jump to card 3",
      intent: "Go straight to a card by its number",
      steps: [{ ref: "Card deck", action: "setPage", args: [3] }],
      expect: [{ ref: "Card deck", state: { page: 3 } }],
    },
    {
      id: "pause",
      title: "Pause the rotation",
      intent: "Stop the hero banners rotating on their own",
      previewTitle: AUTOPLAY,
      steps: [
        { ref: "Hero banners", action: "play" },
        { ref: "Hero banners", action: "pause" },
      ],
      expect: [
        { ref: "Hero banners", state: { playing: false } },
        { change: { key: "playing", value: false, source: "agent" } },
      ],
    },
    {
      id: "first-banner",
      title: "Go back to the first banner",
      intent: "With rotation stopped, show the Knight banner",
      previewTitle: AUTOPLAY,
      steps: [{ ref: "Hero banners", action: "setPage", args: [1] }],
      expect: [{ ref: "Hero banners", state: { page: 1, playing: false } }],
    },
  ],
});
