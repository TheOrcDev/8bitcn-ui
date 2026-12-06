import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "dialog",
  behaviors: [
    {
      id: "open",
      title: "Open the dialog",
      intent: "Open the Edit profile dialog",
      steps: [{ ref: "Open Dialog", action: "setOpen", args: [true] }],
      expect: [
        { ref: "dialog", state: { open: true, label: "Edit profile" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "type-name",
      title: "Type a name",
      intent: "Fill in the Name field inside the open dialog",
      steps: [{ ref: "Name", action: "setValue", args: ["Player One"] }],
      expect: [{ ref: "Name", state: { value: "Player One" } }],
    },
    {
      id: "save",
      title: "Save closes the dialog",
      intent: "Press Save changes to close the dialog",
      steps: [{ ref: "Save changes", action: "press" }],
      expect: [
        { ref: "dialog", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "close-button",
      title: "Close with the X button",
      intent: "Open the dialog, then dismiss it with Close",
      steps: [
        // The dialog by kind: its label follows the trigger or the title,
        // depending on when it last registered, and typing re-registers it.
        { ref: "dialog", action: "setOpen", args: [true] },
        { ref: "Close", action: "press" },
      ],
      expect: [{ ref: "dialog", state: { open: false } }],
    },
    {
      id: "keyboard",
      title: "Dialog pattern",
      intent:
        "Check focus, name and Escape against the ARIA modal dialog pattern",
      ciOnly: true,
      steps: [{ ref: "dialog", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "dialog", ref: "dialog" },
    },
  ],
});
