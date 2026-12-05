import { defineBehaviors } from "@/lib/behaviors/define";

const PAGES = "8-bit Pagination with pages";

export default defineBehaviors({
  item: "pagination",
  behaviors: [
    {
      id: "next",
      title: "Go to the next page",
      intent: "Step from page 1 to page 2",
      previewTitle: PAGES,
      steps: [{ ref: "Quest log", action: "next" }],
      expect: [
        { ref: "Quest log", state: { page: 2 } },
        { change: { key: "page", value: 2, source: "agent" } },
      ],
    },
    {
      id: "previous",
      title: "Go back a page",
      intent: "Step from page 2 back to page 1",
      previewTitle: PAGES,
      steps: [{ ref: "Quest log", action: "previous" }],
      expect: [{ ref: "Quest log", state: { page: 1 } }],
    },
    {
      id: "page-3",
      title: "Jump to page 3",
      intent: "Go straight to a page by its number",
      previewTitle: PAGES,
      steps: [{ ref: "Quest log", action: "setPage", args: [3] }],
      expect: [
        { ref: "Quest log", state: { page: 3 } },
        {
          dom: {
            selector: "[data-slot='pagination-link'][aria-current='page']",
            text: "3",
          },
        },
      ],
    },
    {
      id: "next-on-last",
      title: "Next on the last page does nothing",
      intent: "On page 5 of 5 there is no next page, so the step is refused",
      previewTitle: PAGES,
      steps: [
        { ref: "Quest log", action: "setPage", args: [5] },
        { ref: "Quest log", action: "next" },
      ],
      expect: [
        { ref: "Quest log", refused: "changed nothing" },
        { ref: "Quest log", state: { page: 5 } },
      ],
    },
  ],
});
