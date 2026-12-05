/**
 * sidebar-nav: the UI SDK primitive behind the 8bit sidebar block. It holds what
 * shadcn's `SidebarProvider` can't tell an agent: whether the sidebar is
 * expanded, and which nav entry is active.
 *
 * Options
 * - `open` + `onOpenChange(open, details)`, or `defaultOpen` (default true).
 *   Pass shadcn's `open` and `setOpen` from `useSidebar()` to follow it.
 * - `value` + `onValueChange(value, details)`, or `defaultValue`: the active
 *   nav entry's label, or `null`.
 * - `items`: every nav entry's label, so an agent can pick one that's behind
 *   a closed group. Entries rendered as `item` parts are added on their own.
 *
 * State (in the agent snapshot): `open`, `value`.
 *
 * Api, and the agent's actions
 * - `setOpen(open)` and `toggle()` expand or collapse the sidebar.
 * - `setValue(label)` makes a nav entry active; an unknown one is refused.
 *
 * Slots
 * - `root`: the frame. Name it with `aria-label`.
 * - `trigger`: the button that expands and collapses the sidebar.
 * - `item`: a nav entry, keyed by `value`; pressing it makes it active.
 */
import { createChange, definePrimitive } from "@ui-sdk/core";

export type SidebarReason = "trigger" | "item" | "set-open" | "set-value";

export interface SidebarItem {
  label: string;
  value: string;
}

export interface SidebarOptions {
  defaultOpen?: boolean;
  defaultValue?: string | null;
  /** Every nav entry's label, including ones inside closed groups. */
  items?: readonly string[];
  onOpenChange?: (open: boolean, details: { reason: SidebarReason }) => void;
  onValueChange?: (
    value: string | null,
    details: { reason: SidebarReason }
  ) => void;
  open?: boolean;
  value?: string | null;
}

export interface SidebarState {
  items: SidebarItem[];
  open: boolean;
  value: string | null;
}

export interface SidebarPartState {
  open: boolean;
  value: string | null;
}

export interface SidebarItemState {
  active: boolean;
}

function toItems(labels: readonly string[] | undefined): SidebarItem[] {
  return (labels ?? []).map((label) => ({ label, value: label }));
}

function openAttrs(open: boolean) {
  return {
    "data-state": open ? "expanded" : "collapsed",
    "data-open": open ? "" : undefined,
    "data-closed": open ? undefined : "",
  };
}

export const sidebar = definePrimitive({
  name: "sidebar-nav",
  options: {
    open: "boolean",
    defaultOpen: "boolean",
    onOpenChange: "callback",
    value: "value",
    defaultValue: "value",
    onValueChange: "callback",
    items: "value",
  },
  controlled: ["open", "value"],
  state: (options: SidebarOptions): SidebarState => ({
    items: toItems(options.items),
    open: options.open ?? options.defaultOpen ?? true,
    value: options.value ?? options.defaultValue ?? null,
  }),
  sync: (options: SidebarOptions): Partial<SidebarState> => {
    const synced: Partial<SidebarState> = { items: toItems(options.items) };
    if (options.open !== undefined) {
      synced.open = options.open;
    }
    if (options.value !== undefined) {
      synced.value = options.value;
    }
    return synced;
  },
  api: (context) => {
    const change = createChange(context);
    const { store } = context;

    // Labels of the item parts on the page, in page order, plus `items`.
    const labels = () => {
      const known = new Set(store.get().items.map((item) => item.value));
      for (const part of context.parts()) {
        const label = (part.props as { value?: unknown }).value;
        if (part.slot === "item" && typeof label === "string") {
          known.add(label);
        }
      }
      return [...known];
    };

    const pick = (value: string, reason: SidebarReason) => {
      const found = labels().find(
        (label) => label.toLowerCase() === String(value).toLowerCase()
      );
      if (found === undefined) {
        throw new Error(
          `No nav entry "${String(value)}". Entries: ${labels().join(", ")}.`
        );
      }
      return change("value", found, { reason });
    };

    return {
      /** Expands (`true`) or collapses (`false`) the sidebar. */
      setOpen(open: boolean) {
        if (typeof open !== "boolean") {
          throw new Error(
            `setOpen takes true or false, not ${JSON.stringify(open) ?? "nothing"}.`
          );
        }
        return change("open", open, { reason: "set-open" });
      },
      /** Collapses an expanded sidebar, or expands a collapsed one. */
      toggle() {
        return change("open", !store.get().open, { reason: "trigger" });
      },
      /** Makes the nav entry with this label active. */
      setValue(value: string) {
        return pick(value, "set-value");
      },
      /** Every nav entry, for the agent's closed list. */
      allItems(): SidebarItem[] {
        return labels().map((label) => ({ label, value: label }));
      },
      press(value: string) {
        return pick(value, "item");
      },
    };
  },
  agent: {
    actions: ["setOpen", "setValue"],
    closed: true,
    items: (api) => api.allItems(),
  },
  slots: (slot) => ({
    root: slot<object, SidebarPartState>({
      state: (state) => ({ open: state.open, value: state.value }),
      attrs: (state) => openAttrs(state.open),
    }),
    trigger: slot<object, SidebarPartState>({
      state: (state) => ({ open: state.open, value: state.value }),
      attrs: (state) => ({
        "aria-expanded": state.open ? "true" : "false",
        ...openAttrs(state.open),
      }),
      press: ({ api }) => {
        api.toggle();
      },
    }),
    item: slot<{ value: string }, SidebarItemState>({
      props: { value: "string" },
      state: (state, { props }) => ({ active: state.value === props.value }),
      attrs: (state, { props }) => {
        const active = state.value === props.value;
        return {
          "aria-current": active ? "page" : undefined,
          "data-value": props.value,
        };
      },
      press: ({ api, props }) => {
        api.press(props.value);
      },
    }),
  }),
});
