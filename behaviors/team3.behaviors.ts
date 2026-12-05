import { defineBehaviors } from "@/lib/behaviors/define";

// The three READ MORE buttons share their text, so each carries an aria-label
// that adds its case study ("READ MORE PixelForge Studio").
export default defineBehaviors({
  item: "team3",
  behaviors: [
    {
      id: "renders",
      title: "Renders the case studies",
      intent: "See the Case Studies headline and the three studies",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Case Studies" } },
        { dom: { text: "PixelForge Studio" } },
        { dom: { text: "RetroRun Games" } },
        { dom: { text: "IndieStack" } },
        { dom: { selector: "[data-slot='badge']", text: "3x signups" } },
      ],
    },
    {
      id: "read-more",
      title: "Press READ MORE on each study",
      intent: "Open a case study",
      steps: [
        { ref: "READ MORE PixelForge Studio", action: "press" },
        { ref: "READ MORE RetroRun Games", action: "press" },
        { ref: "READ MORE IndieStack", action: "press" },
      ],
      expect: [
        { ref: "READ MORE PixelForge Studio", state: { actions: ["press"] } },
        { ref: "READ MORE IndieStack", state: { actions: ["press"] } },
      ],
    },
  ],
});
