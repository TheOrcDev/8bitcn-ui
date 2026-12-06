import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "alert-dialog",
  behaviors: [
    {
      id: "open",
      title: "Open and read the warning",
      intent: "Open the confirmation and read what it will do",
      steps: [{ ref: "Open", action: "setOpen", args: [true] }],
      expect: [
        {
          ref: "alert-dialog",
          state: { open: true, label: "Are you absolutely sure?" },
        },
        { dom: { role: "alertdialog", text: "This action cannot be undone" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "cancel",
      title: "Cancel closes it",
      intent: "Back out with Cancel",
      steps: [{ ref: "Cancel", action: "press" }],
      expect: [
        // Back to the trigger's name once it has faded out.
        { ref: "Open", state: { component: "alert-dialog", open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "continue",
      title: "Continue confirms and closes",
      intent: "Reopen the confirmation and agree with Continue",
      steps: [
        { ref: "Open", action: "setOpen", args: [true] },
        { ref: "Continue", action: "press" },
      ],
      expect: [
        { ref: "alert-dialog", state: { open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Alert dialog pattern",
      intent:
        "Check focus on Cancel, the name, the description and Escape against the ARIA alert dialog pattern",
      ciOnly: true,
      // Last: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "Open", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "alertdialog", ref: "alert-dialog" },
    },
  ],
});
