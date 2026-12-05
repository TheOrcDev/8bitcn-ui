/**
 * game-menu: the UI SDK primitive behind the gaming menus (main-menu,
 * pause-menu, game-over) and, through `defineChoicePrimitive`, the
 * difficulty select. A fixed list of entries rendered as 8bit buttons; the
 * value is the entry chosen last.
 *
 * Options
 * - `items`: the entries, `{ value, label }`.
 * - `value` + `onValueChange(value, details)`: controlled. `details.reason` is
 *   "item-press" for a press and "set-value" for `setValue`; `details.source`
 *   is "agent" for agents.
 * - `defaultValue`: uncontrolled start (`null` = nothing chosen yet).
 *
 * State (in the agent snapshot): `value`, and `items` for the closed list.
 *
 * Api, and the agent's action
 * - `setValue(entry)`: chooses an entry by value or label. An entry that isn't
 *   in `items` is refused with the list of entries.
 * - `pressItem(value, event?)`: what an entry's button calls (reason
 *   "item-press"). Like `setValue`, it returns `false` when nothing changed.
 *
 * Slots
 * - `root`: a `group`. Name it with `aria-label`.
 */
import {
  type ChangeDetails,
  createChange,
  definePrimitive,
} from "@ui-sdk/core";

export interface ChoiceItem {
  label: string;
  value: string;
}

export type ChoiceReason = "item-press" | "set-value";

export interface ChoiceOptions {
  defaultValue?: string | null;
  items?: readonly ChoiceItem[];
  onValueChange?: (
    value: string | null,
    details: ChangeDetails<ChoiceReason>
  ) => void;
  value?: string | null;
}

export interface ChoiceState {
  items: ChoiceItem[];
  value: string | null;
}

const NO_ITEMS: ChoiceItem[] = [];

function itemsOf(options: ChoiceOptions): ChoiceItem[] {
  return options.items ? [...options.items] : NO_ITEMS;
}

function listItems(items: readonly ChoiceItem[]) {
  return items.map((item) => item.label).join(", ");
}

/** The entry `wanted` names, by value or by label (any case). */
export function findChoice(
  items: readonly ChoiceItem[],
  wanted: unknown
): ChoiceItem | undefined {
  if (typeof wanted !== "string") {
    return;
  }
  const exact = items.find((item) => item.value === wanted);
  if (exact) {
    return exact;
  }
  const lower = wanted.trim().toLowerCase();
  return items.find(
    (item) =>
      item.label.toLowerCase() === lower || item.value.toLowerCase() === lower
  );
}

/** A choice primitive under its own name, so each block reads as its own kind. */
export function defineChoicePrimitive<Name extends string>(name: Name) {
  return definePrimitive({
    name,
    options: {
      items: "value",
      value: "value",
      defaultValue: "value",
      onValueChange: "callback",
    },
    controlled: ["value"],
    state: (options: ChoiceOptions): ChoiceState => ({
      items: itemsOf(options),
      value: options.value ?? options.defaultValue ?? null,
    }),
    sync: (options) => {
      const synced: Partial<ChoiceState> = { items: itemsOf(options) };
      if (options.value !== undefined) {
        synced.value = options.value;
      }
      return synced;
    },
    api: (context) => {
      const change = createChange(context);

      const resolve = (wanted: unknown) => {
        const { items } = context.store.get();
        const item = findChoice(items, wanted);
        if (!item) {
          throw new Error(
            `No item ${JSON.stringify(wanted) ?? "nothing"}. Its items: ${listItems(items)}.`
          );
        }
        return item;
      };

      return {
        /** Chooses an entry by its value or label. */
        setValue(entry: string, event?: Event) {
          return change("value", resolve(entry).value, {
            reason: "set-value",
            event,
          });
        },
        /**
         * What an entry's button calls. Returns `false` when the entry was
         * already the value, so a menu can still run it again.
         */
        pressItem(entry: string, event?: Event) {
          return change("value", resolve(entry).value, {
            reason: "item-press",
            event,
          });
        },
      };
    },
    slots: (slot) => ({
      root: slot<Record<never, never>, { value: string | null }>({
        role: "group",
        state: (state) => ({ value: state.value }),
        attrs: (state) => ({
          "data-value": state.value ?? undefined,
        }),
      }),
    }),
    agent: { actions: ["setValue"], closed: true },
  });
}

export const gameMenu = defineChoicePrimitive("game-menu");
