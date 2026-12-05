import { defineBehaviors } from "@/lib/behaviors/define";

const PAGES = "8-bit Pagination with pages";
const FLOORS = "Dungeon floors";

export default defineBehaviors({
  item: "pagination",
  behaviors: [
    {
      id: "main-next",
      title: "Go down a floor",
      intent: "On the main preview, step from page 2 to page 3",
      steps: [{ ref: FLOORS, action: "next" }],
      expect: [
        { ref: FLOORS, state: { page: 3 } },
        { change: { key: "page", value: 3, source: "agent" } },
        {
          dom: {
            selector: "[data-slot='pagination-link'][aria-current='page']",
            text: "3",
          },
        },
      ],
    },
    {
      id: "main-first",
      title: "Back to the first floor",
      intent: "On the main preview, jump to page 1",
      steps: [{ ref: FLOORS, action: "setPage", args: [1] }],
      expect: [{ ref: FLOORS, state: { page: 1 } }],
    },
    {
      id: "main-previous-on-first",
      title: "Previous on the first page does nothing",
      intent: "On page 1 there is no previous page, so the step is refused",
      steps: [{ ref: FLOORS, action: "previous" }],
      expect: [
        { ref: FLOORS, refused: "changed nothing" },
        { ref: FLOORS, state: { page: 1 } },
      ],
    },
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
