import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "drawer",
  behaviors: [
    {
      id: "open",
      title: "Open the quest log",
      intent: "Open the Daily Quest drawer and read it",
      steps: [{ ref: "Open Quest Log", action: "setOpen", args: [true] }],
      expect: [
        { ref: "drawer", state: { open: true, label: "Daily Quest" } },
        { dom: { role: "dialog", text: "Set your daily XP target" } },
        { change: { key: "open", value: true } },
      ],
    },
    {
      id: "raise-target",
      title: "Raise the XP target",
      intent: "Press Increase to add 10 XP to the daily target",
      steps: [{ ref: "Increase", action: "press" }],
      expect: [{ dom: { role: "dialog", text: "360" } }],
    },
    {
      id: "peek",
      title: "Lower it to a peek",
      intent: "Move the drawer to its smaller snap point",
      steps: [{ ref: "Daily Quest", action: "setSnapPoint", args: [0.3] }],
      expect: [
        { ref: "Daily Quest", state: { snapPoint: 0.3 } },
        { change: { key: "snapPoint", value: 0.3 } },
      ],
    },
    {
      id: "expand",
      title: "Raise it back to full",
      intent: "Move the drawer back to the whole sheet",
      steps: [
        { ref: "Daily Quest", action: "setSnapPoint", args: ["content"] },
      ],
      expect: [{ ref: "Daily Quest", state: { snapPoint: "content" } }],
    },
    {
      id: "submit",
      title: "Accept the quest",
      intent: "Press Accept Quest, which closes the drawer",
      steps: [{ ref: "Accept Quest", action: "press" }],
      expect: [
        // Back to the trigger's name once it has slid out.
        { ref: "Open Quest Log", state: { component: "drawer", open: false } },
        { change: { key: "open", value: false } },
      ],
    },
    {
      id: "retreat",
      title: "Retreat closes it",
      intent: "Reopen the drawer, then back out with Retreat",
      steps: [
        { ref: "Open Quest Log", action: "setOpen", args: [true] },
        { ref: "Retreat", action: "press" },
      ],
      expect: [
        { ref: "Open Quest Log", state: { component: "drawer", open: false } },
      ],
    },
    {
      id: "keyboard",
      title: "Dialog pattern",
      intent:
        "Check focus, name and Escape against the ARIA modal dialog pattern",
      ciOnly: true,
      // Last: the pattern presses Escape, which also stops the player.
      steps: [{ ref: "Open Quest Log", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "dialog", ref: "Daily Quest" },
    },
  ],
});
