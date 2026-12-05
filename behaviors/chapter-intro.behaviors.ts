import { defineBehaviors } from "@/lib/behaviors/define";

// Chapter Intro is static (decision Q4): a render check of its title and text.
export default defineBehaviors({
  item: "chapter-intro",
  behaviors: [
    {
      id: "read-title",
      title: "Read the chapter title",
      intent: "See which level starts",
      steps: [],
      expect: [{ dom: { role: "heading", name: "LEVEL 1: FIERY SKELETONS" } }],
    },
    {
      id: "read-subtitle",
      title: "Read the objective",
      intent: "See what the chapter asks of the player",
      steps: [],
      expect: [{ dom: { text: "Defeat the skeletons to unlock the gate." } }],
    },
  ],
});
