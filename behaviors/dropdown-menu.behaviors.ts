import { defineBehaviors } from "@/lib/behaviors/define";

const OPTIONS = "Dropdown menu options";

export default defineBehaviors({
  item: "dropdown-menu",
  behaviors: [
    {
      id: "open",
      title: "Open the menu",
      intent: "Open the account menu and read its items",
      steps: [{ ref: "Open", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Open", state: { component: "menu", open: true } },
        { dom: { role: "menuitem", text: "Profile" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "pick",
      title: "Pick an item",
      intent: "Choose Profile from the account menu, which closes it",
      steps: [
        // The trigger Button shares the menu's name, so name the menu by
        // section and kind; "menu" alone would match both previews.
        {
          ref: "8-bit Dropdown Menu component > menu",
          action: "press",
          args: ["Profile"],
        },
      ],
      expect: [
        { ref: "Open", state: { component: "menu", open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "radio",
      title: "Pick a difficulty",
      intent: "Set the difficulty to Hard, then reopen the menu to check it",
      previewTitle: OPTIONS,
      steps: [
        { ref: `${OPTIONS} > menu`, action: "press", args: ["Hard"] },
        { ref: "Game options", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "Game options", state: { component: "menu", open: true } },
        {
          dom: {
            role: "menuitemradio",
            selector: "[data-checked]",
            text: "Hard",
          },
        },
      ],
    },
    {
      id: "checkbox",
      title: "Toggle a checkbox item",
      intent: "Turn on Damage numbers, then reopen the menu to check it",
      previewTitle: OPTIONS,
      steps: [
        { ref: `${OPTIONS} > menu`, action: "press", args: ["Damage numbers"] },
        { ref: "Game options", action: "setOpen", args: [true] },
      ],
      expect: [
        {
          dom: {
            role: "menuitemcheckbox",
            selector: "[data-checked]",
            text: "Damage numbers",
          },
        },
      ],
    },
    {
      id: "submenu",
      title: "Pick from a submenu",
      intent: "Open Invite to party and choose Mage, which closes both menus",
      previewTitle: OPTIONS,
      steps: [
        { ref: "Game options", action: "setOpen", args: [true] },
        { ref: "Invite to party", action: "setOpen", args: [true] },
        { ref: "Invite to party", action: "press", args: ["Mage"] },
      ],
      expect: [
        { ref: "Game options", state: { component: "menu", open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Menu pattern",
      intent:
        "Check the roles, focus and arrow keys against the ARIA menu pattern",
      previewTitle: OPTIONS,
      ciOnly: true,
      // Last on the page: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "Game options", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "menu", ref: "menu" },
    },
  ],
});
