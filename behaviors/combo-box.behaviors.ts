import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "combo-box",
  behaviors: [
    {
      id: "open",
      title: "Open the framework list",
      intent: "See the frameworks to choose from",
      // The trigger button shares the "Framework" label; setOpen is the
      // combobox's own action.
      steps: [{ ref: "Framework", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Framework", state: { component: "combobox", open: true } },
      ],
    },
    {
      id: "search",
      title: "Search for nu",
      intent: "Type a query to narrow the list",
      steps: [{ ref: "Framework", action: "setQuery", args: ["nu"] }],
      expect: [
        { ref: "Framework", state: { component: "combobox", query: "nu" } },
        { dom: { selector: "[data-slot='combobox-item']", text: "Nuxt.js" } },
      ],
    },
    {
      id: "filtered",
      title: "Only matches can be chosen",
      intent: "Learn which items the query left",
      steps: [{ ref: "Framework", action: "setValue", args: ["Remix"] }],
      expect: [{ ref: "Framework", refused: "Its items: Nuxt.js" }],
    },
    {
      id: "choose",
      title: "Choose Nuxt.js",
      intent: "Pick an item and see it on the button",
      steps: [{ ref: "Framework", action: "setValue", args: ["Nuxt.js"] }],
      expect: [
        {
          ref: "Framework",
          state: { component: "combobox", value: "nuxt.js" },
        },
        {
          dom: { selector: "[data-slot='combobox-trigger']", text: "Nuxt.js" },
        },
        { change: { key: "value", ref: "Framework", value: "nuxt.js" } },
      ],
    },
    {
      id: "clear",
      title: "Clear the choice",
      intent: "Go back to no framework",
      steps: [{ ref: "Framework", action: "clear" }],
      expect: [
        { ref: "Framework", state: { component: "combobox", value: null } },
        {
          dom: {
            selector: "[data-slot='combobox-trigger']",
            text: "Select framework",
          },
        },
      ],
    },
    {
      id: "keyboard",
      title: "Combobox pattern",
      intent:
        "Check the open popup's search field and list against the ARIA combobox pattern",
      ciOnly: true,
      steps: [{ ref: "Framework", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "combobox", ref: "Framework" },
    },
  ],
});
