import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "slider",
  behaviors: [
    {
      id: "set-volume",
      title: "Set Volume",
      intent: "Set a slider to a number",
      inputs: { volume: { type: "number", default: 50 } },
      steps: [{ ref: "Volume", action: "setValue", args: ["{{volume}}"] }],
      expect: [
        { ref: "Volume", state: { value: "{{volume}}" } },
        { change: { key: "value", value: "{{volume}}" } },
      ],
    },
    {
      id: "out-of-range",
      title: "Refuse a value out of range",
      intent: "Learn the slider's range when a value is too big",
      steps: [{ ref: "Brightness", action: "setValue", args: [150] }],
      expect: [
        { ref: "Brightness", refused: "from 0 to 100" },
        { ref: "Brightness", state: { value: 70 } },
      ],
    },
    {
      id: "keyboard",
      title: "Slider pattern",
      intent:
        "Check roles, values and arrow/Home/End keys against the ARIA slider pattern",
      ciOnly: true,
      steps: [],
      expect: [],
      pattern: { name: "slider", ref: "Volume" },
    },
  ],
});
