import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "footer1",
  behaviors: [
    {
      id: "renders",
      title: "Renders the footer",
      intent: "See the brand, the three link columns and the copyright",
      steps: [],
      expect: [
        { dom: { role: "heading", name: "8bitcn" } },
        { dom: { role: "heading", name: "Product" } },
        { dom: { role: "heading", name: "Resources" } },
        { dom: { role: "heading", name: "Legal" } },
        { dom: { text: "2026 8bitcn. All rights reserved." } },
      ],
    },
    {
      id: "links",
      title: "Every footer link is followable",
      intent: "Find the footer links as links an agent can press",
      steps: [],
      expect: [
        { dom: { selector: "ul a", role: "link", count: 11 } },
        { ref: "Documentation", state: { actions: ["press"] } },
        { ref: "Changelog", state: { actions: ["press"] } },
        { ref: "License", state: { actions: ["press"] } },
      ],
    },
    {
      id: "get-started",
      title: "Press GET STARTED",
      intent: "Start using the product from the footer",
      steps: [{ ref: "GET STARTED", action: "press" }],
      expect: [{ ref: "GET STARTED", state: { actions: ["press"] } }],
    },
  ],
});
