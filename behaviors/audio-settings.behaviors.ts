import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "audio-settings",
  behaviors: [
    {
      id: "set-volumes",
      title: "Set the volumes",
      intent: "Turn the master volume down and the sound effects up",
      inputs: {
        master: { type: "number", default: 40 },
        sfx: { type: "number", default: 90 },
      },
      steps: [
        { ref: "Master Volume", action: "setValue", args: ["{{master}}"] },
        { ref: "SFX Volume", action: "setValue", args: ["{{sfx}}"] },
      ],
      expect: [
        { ref: "Master Volume", state: { value: "{{master}}" } },
        { ref: "SFX Volume", state: { value: "{{sfx}}" } },
      ],
    },
    {
      id: "mute",
      title: "Mute the audio",
      intent: "Mute all sound",
      steps: [{ ref: "Mute Audio", action: "setChecked", args: [true] }],
      expect: [
        { ref: "Mute Audio", state: { checked: true } },
        { change: { key: "checked", value: true } },
      ],
    },
    {
      id: "vibration-off",
      title: "Turn off vibration",
      intent: "Turn off controller vibration",
      steps: [{ ref: "Vibration", action: "setChecked", args: [false] }],
      expect: [{ ref: "Vibration", state: { checked: false } }],
    },
    {
      id: "volume-range",
      title: "Refuse a volume over 100",
      intent: "Learn the volume range",
      steps: [{ ref: "Master Volume", action: "setValue", args: [120] }],
      expect: [{ ref: "Master Volume", refused: "from 0 to 100" }],
    },
  ],
});
