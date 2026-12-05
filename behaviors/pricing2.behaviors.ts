import { defineBehaviors } from "@/lib/behaviors/define";

// MONTHLY and YEARLY are two buttons with aria-pressed; the plans read the
// chosen period's price.
export default defineBehaviors({
  item: "pricing2",
  behaviors: [
    {
      id: "renders",
      title: "Renders monthly prices",
      intent: "See the three plans priced per month",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Level Up Your Plan" } },
        { dom: { selector: "button[aria-pressed='true']", name: "MONTHLY" } },
        { dom: { selector: "span", text: "$12" } },
        { dom: { selector: "span", text: "/mo", count: 3 } },
      ],
    },
    {
      id: "yearly",
      title: "Switch to yearly",
      intent: "See what each plan costs per year",
      steps: [{ ref: "YEARLY", action: "press" }],
      expect: [
        { dom: { selector: "button[aria-pressed='true']", name: "YEARLY" } },
        { dom: { selector: "span", text: "$99" } },
        { dom: { selector: "span", text: "$349" } },
        { dom: { selector: "span", text: "/yr", count: 3 } },
      ],
    },
    {
      id: "monthly",
      title: "Switch back to monthly",
      intent: "Go back to monthly prices",
      steps: [{ ref: "MONTHLY", action: "press" }],
      expect: [
        { dom: { selector: "button[aria-pressed='true']", name: "MONTHLY" } },
        { dom: { selector: "span", text: "$39" } },
        { dom: { selector: "span", text: "/mo", count: 3 } },
      ],
    },
    {
      id: "press-ctas",
      title: "Press each plan's button",
      intent: "Pick a plan",
      steps: [
        { ref: "PLAY FREE", action: "press" },
        { ref: "UPGRADE", action: "press" },
        { ref: "FORM GUILD", action: "press" },
      ],
      expect: [
        { ref: "PLAY FREE", state: { actions: ["press"] } },
        { ref: "UPGRADE", state: { actions: ["press"] } },
        { ref: "FORM GUILD", state: { actions: ["press"] } },
      ],
    },
  ],
});
