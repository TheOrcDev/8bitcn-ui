import { defineBehaviors } from "@/lib/behaviors/define";

// Advanced 1 is a static terminal card (decision Q4): a render check, no
// actions. It has no buttons to press.
export default defineBehaviors({
  item: "advanced1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the terminal",
      intent: "See the Terminal window title and its blinking prompt",
      steps: [],
      expect: [
        { dom: { text: "Terminal" } },
        { dom: { selector: "p.animate-pulse", text: "_" } },
      ],
    },
    {
      id: "lines",
      title: "Shows the install session",
      intent: "Read the commands and their output, line by line",
      steps: [],
      expect: [
        {
          dom: {
            selector: "p",
            text: "> pnpm dlx shadcn@latest add @8bitcn/button",
          },
        },
        { dom: { selector: "p", text: "# Add a block" } },
        { dom: { selector: "p", text: "Done in 0.8s" } },
        { dom: { selector: "p.retro", count: 13 } },
      ],
    },
  ],
});
