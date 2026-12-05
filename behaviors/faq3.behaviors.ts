import { defineBehaviors } from "@/lib/behaviors/define";

// Questions are grouped in one accordion per category ("General", "Setup",
// "Billing"), each named after its category.
const SEARCH = "Search help topics";

export default defineBehaviors({
  item: "faq3",
  behaviors: [
    {
      id: "search",
      title: "Search for install",
      intent: "Type a word to filter the questions down to the matches",
      inputs: { query: { type: "string", default: "install" } },
      steps: [{ ref: SEARCH, action: "setValue", args: ["{{query}}"] }],
      expect: [
        { ref: SEARCH, state: { value: "{{query}}" } },
        { dom: { text: "How do I install components?" } },
        { ref: "General", absent: true },
        { ref: "Billing", absent: true },
      ],
    },
    {
      id: "open-match",
      title: "Open the match",
      intent: "Open the question the search found and read its answer",
      steps: [{ ref: "How do I install components?", action: "open" }],
      expect: [
        { ref: "Setup", state: { value: ["Setup-0"] } },
        { dom: { selector: "[data-open]", text: "Use the shadcn CLI" } },
      ],
    },
    {
      id: "no-results",
      title: "Search with no match",
      intent: "Learn that nothing matches a word the FAQ doesn't use",
      steps: [{ ref: SEARCH, action: "setValue", args: ["dragon"] }],
      expect: [{ dom: { text: "No results found. Try a different search." } }],
    },
    {
      id: "clear",
      title: "Clear the search",
      intent: "Empty the search box to see every question again",
      steps: [{ ref: SEARCH, action: "clear" }],
      expect: [
        { ref: SEARCH, state: { value: "" } },
        { ref: "General", state: { value: [] } },
        { ref: "Billing", state: { value: [] } },
      ],
    },
  ],
});
