import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "advanced3",
  behaviors: [
    {
      id: "renders",
      title: "Renders the newsletter card",
      intent: "See the Join the Guild headline, its badge and the fine print",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "Join the Guild" } },
        { dom: { selector: "[data-slot='badge']", text: "FREE" } },
        { dom: { text: "No spam. Unsubscribe anytime." } },
      ],
    },
    {
      id: "type-email",
      title: "Type an email",
      intent: "Enter the address the newsletter goes to",
      inputs: { email: { type: "string", default: "link@hyrule.gg" } },
      steps: [
        { ref: "Email address", action: "setValue", args: ["{{email}}"] },
      ],
      expect: [{ ref: "Email address", state: { value: "{{email}}" } }],
    },
    {
      id: "subscribe",
      title: "Press SUBSCRIBE",
      intent: "Sign up for the newsletter",
      steps: [{ ref: "SUBSCRIBE", action: "press" }],
      expect: [{ ref: "SUBSCRIBE", state: { actions: ["press"] } }],
    },
  ],
});
