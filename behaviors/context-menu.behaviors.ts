import { defineBehaviors } from "@/lib/behaviors/define";

const GEAR = "Gear slot";

// A context menu has no trigger button: each area's aria-label names its menu.
export default defineBehaviors({
  item: "context-menu",
  behaviors: [
    {
      id: "open",
      title: "Open the menu",
      intent: "Open the account menu, as a right-click would, and read it",
      steps: [{ ref: "Account menu", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Account menu", state: { component: "menu", open: true } },
        { dom: { role: "menuitem", text: "Billing" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "pick",
      title: "Pick an item",
      intent: "Choose Team from the account menu, which closes it",
      steps: [{ ref: "Account menu", action: "press", args: ["Team"] }],
      expect: [
        { ref: "Account menu", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "stance",
      title: "Pick a stance",
      intent: "Set the sword's stance to Defensive, then reopen to check it",
      previewTitle: GEAR,
      steps: [
        { ref: "Sword of Dawn", action: "press", args: ["Defensive"] },
        { ref: "Sword of Dawn", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "Sword of Dawn", state: { open: true } },
        {
          dom: {
            role: "menuitemradio",
            selector: "[data-checked]",
            text: "Defensive",
          },
        },
      ],
    },
    {
      id: "repair",
      title: "Toggle auto repair",
      intent: "Turn on Auto repair, then reopen the menu to check it",
      previewTitle: GEAR,
      steps: [
        { ref: "Sword of Dawn", action: "press", args: ["Auto repair"] },
        { ref: "Sword of Dawn", action: "setOpen", args: [true] },
      ],
      expect: [
        {
          dom: {
            role: "menuitemcheckbox",
            selector: "[data-checked]",
            text: "Auto repair",
          },
        },
      ],
    },
    {
      id: "enchant",
      title: "Pick from a submenu",
      intent: "Open Enchant and choose Frost, which closes both menus",
      previewTitle: GEAR,
      steps: [
        { ref: "Sword of Dawn", action: "setOpen", args: [true] },
        { ref: "Enchant", action: "setOpen", args: [true] },
        { ref: "Enchant", action: "press", args: ["Frost"] },
      ],
      expect: [
        { ref: "Sword of Dawn", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Menu pattern",
      intent:
        "Check the roles, focus and arrow keys against the ARIA menu pattern",
      previewTitle: GEAR,
      ciOnly: true,
      // Last on the page: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "Sword of Dawn", action: "setOpen", args: [true] }],
      expect: [],
      // The area doesn't point at its menu, so check the whole preview.
      pattern: { name: "menu" },
    },
  ],
});
