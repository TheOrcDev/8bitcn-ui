import { defineBehaviors } from "@/lib/behaviors/define";

// Table columns: drag, select, header, type, status, target, limit, reviewer.
const STATUS_CELL = "td:nth-child(5)";
const REVIEWER_CELL = "td:nth-child(8)";

export default defineBehaviors({
  item: "dashboard-01",
  behaviors: [
    {
      id: "switch-tab",
      title: "Switch to Past Performance",
      intent: "Show another view of the proposal",
      steps: [
        {
          ref: "Report tabs",
          action: "setValue",
          args: ["Past Performance"],
        },
      ],
      expect: [
        { ref: "Report tabs", state: { value: "past-performance" } },
        { ref: "View", state: { value: "past-performance" } },
      ],
    },
    {
      id: "back-to-outline",
      title: "Go back to the Outline",
      intent: "Show the table of proposal sections",
      steps: [{ ref: "Report tabs", action: "setValue", args: ["Outline"] }],
      expect: [
        { ref: "Report tabs", state: { value: "outline" } },
        { ref: "Row order", state: { component: "sortable-rows" } },
      ],
    },
    {
      id: "select-rows",
      title: "Select two rows",
      intent: "Pick sections to act on together",
      steps: [
        { ref: "Select Cover page", action: "setChecked", args: [true] },
        {
          ref: "Select Executive summary",
          action: "setChecked",
          args: [true],
        },
      ],
      expect: [
        { ref: "Select Cover page", state: { checked: true } },
        { ref: "Select Executive summary", state: { checked: true } },
        { dom: { text: "2 of 68 row(s) selected." } },
      ],
    },
    {
      id: "clear-selection",
      title: "Clear the selection",
      intent: "Unselect every row on the page",
      steps: [{ ref: "Select all", action: "setChecked", args: [false] }],
      expect: [
        { ref: "Select Cover page", state: { checked: false } },
        { dom: { text: "0 of 68 row(s) selected." } },
      ],
    },
    {
      id: "open-drawer",
      title: "Open the Cover page drawer",
      intent: "See and edit one section's details",
      steps: [{ ref: "Cover page", action: "setOpen", args: [true] }],
      expect: [
        { ref: "Cover page", state: { component: "drawer", open: true } },
      ],
    },
    {
      id: "mark-done",
      title: "Mark the section Done and save",
      intent: "Change a section's status from its drawer",
      steps: [
        { ref: "Status", action: "setValue", args: ["Done"] },
        { ref: "Save changes", action: "press" },
      ],
      expect: [
        { ref: "Status", state: { value: "Done" } },
        {
          dom: {
            selector: `tbody tr:first-child ${STATUS_CELL}`,
            text: "Done",
          },
        },
      ],
    },
    {
      id: "close-drawer",
      title: "Close the drawer",
      intent: "Go back to the table",
      steps: [{ ref: "Cover page", action: "setOpen", args: [false] }],
      expect: [
        { ref: "Cover page", state: { component: "drawer", open: false } },
      ],
    },
    {
      id: "assign-reviewer",
      title: "Assign a reviewer in a row",
      intent: "Pick who reviews an unassigned section",
      inputs: { reviewer: { type: "string", default: "Eddie Lake" } },
      steps: [
        {
          ref: "Reviewer for Innovation and Advantages",
          action: "setValue",
          args: ["{{reviewer}}"],
        },
      ],
      expect: [
        { ref: "Reviewer for Innovation and Advantages", absent: true },
        {
          dom: {
            selector: `tbody tr:nth-child(8) ${REVIEWER_CELL}`,
            text: "{{reviewer}}",
          },
        },
      ],
    },
    {
      id: "hide-column",
      title: "Hide the Status column",
      intent: "Choose which columns the table shows",
      steps: [{ ref: "Customize Columns", action: "press", args: ["status"] }],
      expect: [
        { ref: "Customize Columns", state: { component: "menu", open: false } },
        { dom: { selector: "thead th:nth-child(5)", text: "Target" } },
      ],
    },
    {
      id: "show-column",
      title: "Show the Status column again",
      intent: "Bring a hidden column back",
      steps: [{ ref: "Customize Columns", action: "press", args: ["status"] }],
      expect: [{ dom: { selector: "thead th:nth-child(5)", text: "Status" } }],
    },
    {
      id: "copy-row",
      title: "Copy a section from its row menu",
      intent: "Duplicate a section below the original",
      steps: [
        {
          ref: "Open menu for Cover page > menu",
          action: "press",
          args: ["Make a copy"],
        },
      ],
      expect: [
        {
          dom: {
            selector: "tbody tr:nth-child(2) td:nth-child(3)",
            text: "Cover page (copy)",
          },
        },
        { dom: { text: "0 of 69 row(s) selected." } },
      ],
    },
    {
      id: "delete-row",
      title: "Delete the copy (asks a person)",
      intent: "Remove a section; an agent must ask a person first",
      needsPerson: true,
      steps: [
        {
          ref: "Open menu for Cover page (copy) > menu",
          action: "press",
          args: ["Delete"],
        },
      ],
      expect: [{ dom: { text: "0 of 68 row(s) selected." } }],
    },
    {
      id: "move-row",
      title: "Move Executive summary to the top",
      intent: "Reorder sections without dragging",
      inputs: {
        row: { type: "string", default: "Executive summary" },
        position: { type: "number", default: 1 },
      },
      steps: [
        {
          ref: "Row order",
          action: "move",
          args: ["{{row}}", "{{position}}"],
        },
      ],
      expect: [
        { change: { key: "order", ref: "Row order" } },
        {
          dom: {
            selector: "tbody tr:first-child td:nth-child(3)",
            text: "{{row}}",
          },
        },
      ],
    },
    {
      id: "unknown-row",
      title: "Refuse a row that isn't there",
      intent: "Learn which rows can move",
      steps: [{ ref: "Row order", action: "move", args: ["Dragon lair", 1] }],
      expect: [{ ref: "Row order", refused: 'No row "Dragon lair"' }],
    },
  ],
});
