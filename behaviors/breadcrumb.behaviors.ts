import { defineBehaviors } from "@/lib/behaviors/define";

const TRAIL = "8-bit Breadcrumb trail";

export default defineBehaviors({
  item: "breadcrumb",
  behaviors: [
    {
      id: "current-page",
      title: "Mark the current page",
      intent: "The last crumb is the current page, with aria-current",
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='breadcrumb-page'][aria-current='page']",
            text: "Breadcrumb",
          },
        },
        {
          dom: {
            selector:
              "nav[aria-label='breadcrumb'] a[data-slot='breadcrumb-link']",
            count: 2,
          },
        },
      ],
    },
    {
      id: "press-crumb",
      title: "Press the Inventory crumb",
      intent: "Follow a crumb back up the trail",
      previewTitle: TRAIL,
      steps: [{ ref: "Inventory", action: "press" }],
      expect: [
        {
          dom: {
            selector: "a[data-slot='breadcrumb-link'][href='#inventory']",
            name: "Inventory",
          },
        },
      ],
    },
    {
      id: "trail-current-page",
      title: "Potions is the current page",
      intent: "The trail ends on the current page, marked with aria-current",
      previewTitle: TRAIL,
      steps: [],
      expect: [
        {
          dom: {
            selector: "[data-slot='breadcrumb-page'][aria-current='page']",
            text: "Potions",
          },
        },
      ],
    },
  ],
});
