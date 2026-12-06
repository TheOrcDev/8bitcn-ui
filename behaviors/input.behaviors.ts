import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "input",
  behaviors: [
    {
      id: "type",
      title: "Type a player name",
      intent: "Fill in a text field",
      inputs: { name: { type: "string", default: "Link" } },
      steps: [{ ref: "Player name", action: "setValue", args: ["{{name}}"] }],
      expect: [
        { ref: "Player name", state: { value: "{{name}}" } },
        { change: { key: "value", ref: "Player name", value: "{{name}}" } },
      ],
    },
    {
      id: "clear",
      title: "Clear the name",
      intent: "Empty the field",
      steps: [{ ref: "Player name", action: "clear" }],
      expect: [{ ref: "Player name", state: { value: "" } }],
    },
    {
      id: "max-length",
      title: "Refuse a code past maxLength",
      intent: "Learn how much text the field takes",
      previewTitle: "Input states",
      steps: [
        { ref: "Cheat code", action: "setValue", args: ["UPUPDOWNDOWN"] },
      ],
      expect: [
        { ref: "Cheat code", refused: "takes at most 8 characters" },
        { ref: "Cheat code", state: { value: "" } },
      ],
    },
    {
      id: "fits",
      title: "Enter a code that fits",
      intent: "Fill in a capped field",
      previewTitle: "Input states",
      steps: [{ ref: "Cheat code", action: "setValue", args: ["IDDQD"] }],
      expect: [{ ref: "Cheat code", state: { value: "IDDQD" } }],
    },
    {
      id: "disabled",
      title: "Disabled input refuses text",
      intent: "Learn that a disabled field can't be edited",
      previewTitle: "Input states",
      steps: [{ ref: "Locked slot", action: "setValue", args: ["Zelda"] }],
      expect: [
        { ref: "Locked slot", refused: "takes no setValue" },
        { ref: "Locked slot", state: { disabled: true } },
      ],
    },
  ],
});
