import { defineBehaviors } from "@/lib/behaviors/define";

// Table is static markup (decision Q4): a render check on its roles.
export default defineBehaviors({
  item: "table",
  behaviors: [
    {
      id: "renders",
      title: "Renders the invoices table",
      intent: "Read the table and its caption",
      steps: [],
      expect: [
        { dom: { role: "table" } },
        {
          dom: { selector: "caption", text: "A list of your recent invoices." },
        },
        { dom: { selector: "tbody tr", count: 3 } },
      ],
    },
    {
      id: "headers",
      title: "Column headers are named",
      intent: "Read the Invoice and Status column headers",
      steps: [],
      expect: [
        { dom: { selector: "thead th", name: "Invoice" } },
        { dom: { selector: "thead th", name: "Status" } },
      ],
    },
  ],
});
