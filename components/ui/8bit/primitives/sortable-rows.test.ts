import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import {
  moveEntry,
  sortableRows,
} from "@/components/ui/8bit/primitives/sortable-rows";

const MARKUP = `<root aria-label="Row order"></root>`;
const ROWS = ["Cover page", "Table of contents", "Executive summary"];

const mounted: { unmount: () => void }[] = [];
function mountRows() {
  const view = mount(sortableRows, { defaultOrder: ROWS }, MARKUP);
  mounted.push(view);
  return view;
}

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("sortable-rows", () => {
  test("moveEntry moves one entry and keeps the rest in order", () => {
    expect(moveEntry(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(moveEntry(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
  });

  test("move puts a row at a position, by label in any case", async () => {
    const view = mountRows();
    view.api.move("executive SUMMARY", 1);
    await view.settle();
    expect(view.state.order).toEqual([
      "Executive summary",
      "Cover page",
      "Table of contents",
    ]);
    expect(view.changes.map((change) => change.reason)).toEqual(["move"]);
  });

  test("drag reorders by index, as dnd-kit reports it", async () => {
    const view = mountRows();
    view.api.drag(0, 2);
    await view.settle();
    expect(view.state.order).toEqual([
      "Table of contents",
      "Executive summary",
      "Cover page",
    ]);
    expect(view.changes.map((change) => change.reason)).toEqual(["drag"]);
  });

  test("refuses unknown rows and positions out of range", () => {
    const view = mountRows();
    expect(() => view.api.move("Dragon lair", 1)).toThrow('No row "Dragon lair"');
    expect(() => view.api.move("Cover page", 0)).toThrow(
      "move takes a position from 1 to 3"
    );
    expect(() => view.api.move("Cover page", 1.5)).toThrow("from 1 to 3");
  });

  test("renders a group on the server", () => {
    const html = checkServer(sortableRows, { defaultOrder: ROWS }, MARKUP);
    expect(html).toContain('role="group"');
  });
});
