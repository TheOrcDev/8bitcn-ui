/**
 * sortable-rows: the UI SDK primitive behind dashboard-01's drag-to-reorder
 * table. dnd-kit drags rows for people; an agent can't drag, so it calls
 * `move(row, position)` instead, and both end in the same `onOrderChange`.
 *
 * Options
 * - `order` + `onOrderChange(order, details)`, or `defaultOrder`: every
 *   row's label, top to bottom. `details.reason` is "move" or "drag".
 *
 * State (in the agent snapshot): `order`.
 *
 * Api, and the agent's actions
 * - `move(row, position)`: puts the row with that label at `position`
 *   (1 is the top). An unknown row or a position out of range is refused.
 * - `drag(from, to)`: the same move by index, for the dnd-kit `onDragEnd`.
 *
 * Slots
 * - `root`: a group around the table. Name it with `aria-label`.
 */
import { createChange, definePrimitive } from "@ui-sdk/core";

export type SortableRowsReason = "move" | "drag";

export interface SortableRowsOptions {
  defaultOrder?: readonly string[];
  onOrderChange?: (
    order: string[],
    details: { reason: SortableRowsReason }
  ) => void;
  order?: readonly string[];
}

export interface SortableRowsState {
  order: string[];
}

/** `order` with the entry at `from` moved to `to` (both zero-based). */
export function moveEntry<T>(order: readonly T[], from: number, to: number) {
  const next = [...order];
  const [entry] = next.splice(from, 1);
  if (entry !== undefined) {
    next.splice(to, 0, entry);
  }
  return next;
}

export const sortableRows = definePrimitive({
  name: "sortable-rows",
  options: {
    order: "value",
    defaultOrder: "value",
    onOrderChange: "callback",
  },
  controlled: ["order"],
  state: (options: SortableRowsOptions): SortableRowsState => ({
    order: [...(options.order ?? options.defaultOrder ?? [])],
  }),
  sync: (options: SortableRowsOptions): Partial<SortableRowsState> =>
    options.order === undefined ? {} : { order: [...options.order] },
  api: (context) => {
    const change = createChange(context);
    const order = () => context.store.get().order;

    const reorder = (from: number, to: number, reason: SortableRowsReason) => {
      if (from === to) {
        return;
      }
      return change("order", moveEntry(order(), from, to), { reason });
    };

    return {
      /** Moves the row with this label to `position` (1 is the top). */
      move(row: string, position: number) {
        const rows = order();
        const from = rows.findIndex(
          (label) => label.toLowerCase() === String(row).toLowerCase()
        );
        if (from === -1) {
          throw new Error(
            `No row "${String(row)}". Rows start: ${rows.slice(0, 5).join(", ")}.`
          );
        }
        if (
          typeof position !== "number" ||
          !Number.isInteger(position) ||
          position < 1 ||
          position > rows.length
        ) {
          throw new Error(
            `move takes a position from 1 to ${rows.length}, not ${JSON.stringify(position) ?? "nothing"}.`
          );
        }
        return reorder(from, position - 1, "move");
      },
      /** Moves the row at index `from` to index `to`, as a drag does. */
      drag(from: number, to: number) {
        const last = order().length - 1;
        if (from < 0 || from > last || to < 0 || to > last) {
          return;
        }
        return reorder(from, to, "drag");
      },
    };
  },
  agent: { actions: ["move"] },
  slots: (slot) => ({
    root: slot<object, SortableRowsState>({
      role: "group",
      state: (state) => ({ order: state.order }),
    }),
  }),
});
