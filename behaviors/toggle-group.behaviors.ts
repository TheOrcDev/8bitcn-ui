import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "toggle-group",
  behaviors: [
    {
      id: "multiple",
      title: "Turn on bold and italic",
      intent: "Press several toggles of a multiple group at once",
      steps: [
        { ref: "Text style", action: "setValue", args: [["bold", "italic"]] },
      ],
      expect: [
        { ref: "Text style", state: { value: ["bold", "italic"] } },
        { ref: "Toggle bold", state: { pressed: true } },
        { ref: "Toggle italic", state: { pressed: true } },
        { ref: "Toggle strikethrough", state: { pressed: false } },
      ],
    },
    {
      id: "one-toggle",
      title: "Turn italic off",
      intent: "Press one toggle of a multiple group",
      steps: [{ ref: "Toggle italic", action: "setPressed", args: [false] }],
      expect: [
        { ref: "Text style", state: { value: ["bold"] } },
        { change: { key: "value", ref: "Text style", value: ["bold"] } },
      ],
    },
    {
      id: "single",
      title: "Pick Hard difficulty",
      intent: "Choose the one value of a single group",
      previewTitle: "Toggle group single",
      steps: [{ ref: "Difficulty", action: "setValue", args: ["Hard"] }],
      expect: [
        { ref: "Difficulty", state: { value: "hard" } },
        { change: { key: "value", ref: "Difficulty", value: "hard" } },
      ],
    },
    {
      id: "single-unknown",
      title: "Refuse an unknown difficulty",
      intent: "Learn the options when one doesn't exist",
      previewTitle: "Toggle group single",
      steps: [{ ref: "Difficulty", action: "setValue", args: ["Insane"] }],
      expect: [
        { ref: "Difficulty", refused: "Its items: Easy, Normal, Hard" },
        { ref: "Difficulty", state: { value: "hard" } },
      ],
    },
    {
      id: "single-pattern",
      title: "Single group pattern",
      intent:
        "Check the single group's roles, arrows and Space against the ARIA radio group",
      ciOnly: true,
      previewTitle: "Toggle group single",
      steps: [],
      expect: [],
      pattern: { name: "radio-group", ref: "Difficulty" },
    },
  ],
});
