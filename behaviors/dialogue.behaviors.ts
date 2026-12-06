import { defineBehaviors } from "@/lib/behaviors/define";

// Dialogue is static (decision Q4): each line is an Alert next to the
// speaker's Avatar, named by the speaker. The preview shows a line and the
// reply after it.
export default defineBehaviors({
  item: "dialogue",
  behaviors: [
    {
      id: "read-line",
      title: "Read the Orc's line",
      intent: "See who speaks and what they say",
      steps: [],
      expect: [
        { ref: "Orc", state: { component: "avatar" } },
        { dom: { role: "alert", text: "AXE TO THE FACE" } },
      ],
    },
    {
      id: "read-reply",
      title: "Read the next line",
      intent: "See the Goblin's reply",
      steps: [],
      expect: [
        { ref: "Goblin", state: { component: "avatar" } },
        { dom: { role: "alert", text: "Screeches like a dying flute" } },
      ],
    },
  ],
});
