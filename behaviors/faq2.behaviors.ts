import { defineBehaviors } from "@/lib/behaviors/define";

// FAQ 2 is a static card grid of answers (decision Q4): a render check. It has no buttons to press.
export default defineBehaviors({
  item: "faq2",
  behaviors: [
    {
      id: "renders",
      title: "Renders the quick answers",
      intent: "See the Quick Answers headline",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Quick Answers" } },
        { dom: { text: "No scrolling through walls of text" } },
      ],
    },
    {
      id: "sections",
      title: "Shows all six questions",
      intent: "Read each question card",
      steps: [],
      expect: [
        { dom: { text: "What do I get?" } },
        { dom: { text: "Is it free?" } },
        { dom: { text: "What frameworks?" } },
        { dom: { text: "How do I install?" } },
        { dom: { text: "Can I customize?" } },
        { dom: { text: "Need help?" } },
      ],
    },
  ],
});
