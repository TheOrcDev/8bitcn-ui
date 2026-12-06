import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "textarea",
  behaviors: [
    {
      id: "type",
      title: "Write a two-line message",
      intent: "Fill in a multi-line text field",
      inputs: {
        message: { type: "string", default: "Press start\nto continue" },
      },
      steps: [{ ref: "Message", action: "setValue", args: ["{{message}}"] }],
      expect: [
        { ref: "Message", state: { value: "{{message}}" } },
        { change: { key: "value", ref: "Message", value: "{{message}}" } },
      ],
    },
    {
      id: "clear",
      title: "Clear the message",
      intent: "Empty the field",
      steps: [{ ref: "Message", action: "clear" }],
      expect: [{ ref: "Message", state: { value: "" } }],
    },
  ],
});
