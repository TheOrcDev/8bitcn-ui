import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "command",
  behaviors: [
    {
      id: "search",
      title: "Type a query",
      intent: "Search for cal and see only the matching commands",
      steps: [{ ref: "command", action: "setQuery", args: ["cal"] }],
      expect: [
        { ref: "command", state: { query: "cal" } },
        { dom: { role: "option", text: "Calculator" } },
        { change: { key: "query", value: "cal" } },
      ],
    },
    {
      id: "run",
      title: "Run a command",
      intent: "Run Calculator from the filtered list",
      steps: [{ ref: "command", action: "run", args: ["Calculator"] }],
      expect: [{ dom: { text: "Ran Calculator" } }],
    },
    {
      id: "empty",
      title: "Nothing matches",
      intent: "Search for nonsense and get the empty state",
      steps: [{ ref: "command", action: "setQuery", args: ["xyzzy"] }],
      expect: [
        { ref: "command", state: { value: null } },
        { dom: { selector: "[data-empty]", text: "No results found" } },
      ],
    },
    {
      id: "highlight",
      title: "Highlight a command",
      intent: "Clear the search and highlight Billing",
      steps: [
        { ref: "command", action: "setQuery", args: [""] },
        { ref: "command", action: "setValue", args: ["Billing"] },
      ],
      expect: [
        { ref: "command", state: { value: "Billing", query: "" } },
        {
          dom: {
            role: "option",
            selector: "[data-highlighted]",
            text: "Billing",
          },
        },
      ],
    },
  ],
});
