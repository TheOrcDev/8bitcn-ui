import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "select",
  behaviors: [
    {
      id: "open",
      title: "Open the list",
      intent: "See the Theme options",
      steps: [{ ref: "Theme", action: "setOpen", args: [true] }],
      expect: [{ ref: "Theme", state: { open: true } }],
    },
    {
      id: "choose",
      title: "Choose a theme",
      intent: "Pick an option by its name",
      inputs: {
        theme: {
          type: "string",
          default: "Dark",
          enum: ["Light", "Dark", "System"],
        },
      },
      steps: [{ ref: "Theme", action: "setValue", args: ["{{theme}}"] }],
      expect: [{ change: { key: "value", ref: "Theme" } }],
    },
    {
      id: "unknown",
      title: "Refuse an unknown theme",
      intent: "Learn the options when one doesn't exist",
      steps: [{ ref: "Theme", action: "setValue", args: ["Sepia"] }],
      expect: [{ ref: "Theme", refused: "Its items: Light, Dark, System" }],
    },
    {
      id: "clear",
      title: "Clear the choice",
      intent: "Go back to the placeholder",
      steps: [{ ref: "Theme", action: "clear" }],
      expect: [{ ref: "Theme", state: { value: null } }],
    },
    {
      id: "keyboard",
      title: "Select pattern",
      intent:
        "Check the open list's roles, arrows, Home/End and typeahead against the ARIA listbox pattern",
      ciOnly: true,
      // Like Radix, focus moves into the options (no aria-activedescendant),
      // so the open list is checked as a listbox, not as an APG combobox.
      steps: [{ ref: "Theme", action: "setOpen", args: [true] }],
      expect: [],
      pattern: { name: "listbox", ref: "Theme" },
    },
  ],
});
