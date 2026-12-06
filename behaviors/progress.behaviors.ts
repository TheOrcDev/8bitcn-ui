import { defineBehaviors } from "@/lib/behaviors/define";

// Progress is a read-only display (decision Q4): the bridge reads its value,
// min and max but offers no actions. The "Progress control" preview drives one
// from a slider, the way an app drives it from its own state.
export default defineBehaviors({
  item: "progress",
  behaviors: [
    {
      id: "read-default",
      title: "Read the Download bar",
      intent: "Read how far the download is, out of its maximum",
      steps: [],
      expect: [{ ref: "Download", state: { value: 70, min: 0, max: 100 } }],
    },
    {
      id: "read-retro",
      title: "Read the Retro loading bar",
      intent: "Read the segmented bar's value and maximum",
      steps: [],
      expect: [{ ref: "Retro loading", state: { value: 70, max: 100 } }],
    },
    {
      id: "read-only",
      title: "Progress can't be set directly",
      intent: "An agent can't change a progress bar, only read it",
      steps: [{ ref: "Download", action: "setValue", args: [40] }],
      expect: [{ ref: "Download", refused: "setValue" }],
    },
    {
      id: "boost-to-40",
      title: "Boost to 40 fills the meter to 40",
      intent: "Set the Boost slider to 40 and read 40 on the Charge meter",
      previewTitle: "Progress control",
      steps: [{ ref: "Boost", action: "setValue", args: [40] }],
      expect: [
        { ref: "Boost", state: { value: 40 } },
        { ref: "Charge meter", state: { value: 40, max: 100 } },
      ],
    },
  ],
});
