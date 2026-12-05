import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "menubar",
  behaviors: [
    {
      id: "open",
      title: "Open the File menu",
      intent: "Open File from the menubar and read its items",
      steps: [{ ref: "File", action: "setOpen", args: [true] }],
      expect: [
        { ref: "File", state: { component: "menu", open: true } },
        { dom: { role: "menuitem", text: "New Window" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "disabled",
      title: "Disabled item refuses",
      intent: "Try New Incognito Window, which is disabled",
      steps: [{ ref: "File", action: "press", args: ["New Incognito Window"] }],
      expect: [{ ref: "File", refused: "disabled" }],
    },
    {
      id: "switch",
      title: "Switch menus",
      intent: "Move from File to Edit: opening one menu closes the other",
      steps: [
        { ref: "File", action: "setOpen", args: [true] },
        { ref: "Edit", action: "setOpen", args: [true] },
      ],
      expect: [
        { ref: "Edit", state: { open: true } },
        { ref: "File", state: { open: false } },
      ],
    },
    {
      id: "pick",
      title: "Pick an item",
      intent: "Choose Undo from the Edit menu, which closes it",
      steps: [{ ref: "Edit", action: "press", args: ["Undo"] }],
      expect: [
        { ref: "Edit", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "bookmarks",
      title: "Toggle a checkbox item",
      intent: "Turn on Always Show Bookmarks Bar, then reopen View to check it",
      steps: [
        { ref: "View", action: "press", args: ["Always Show Bookmarks Bar"] },
        { ref: "View", action: "setOpen", args: [true] },
      ],
      expect: [
        {
          dom: {
            role: "menuitemcheckbox",
            selector: "[data-checked]",
            text: "Bookmarks Bar",
          },
        },
      ],
    },
    {
      id: "keyboard",
      title: "Menubar pattern",
      intent:
        "Check the tab stop, arrow keys and menus against the ARIA menubar pattern",
      ciOnly: true,
      // Last on the page: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "View", action: "setOpen", args: [false] }],
      expect: [],
      pattern: { name: "menubar", ref: "menubar" },
    },
  ],
});
