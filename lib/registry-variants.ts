// Which UI library an 8bitcn install uses, and how the registry serves each.
//
// `@8bitcn/<name>` installs the UI SDK version. Components that still have
// their Radix-era version also install it as `@8bitcn/radix/<name>`: the
// shadcn CLI turns that into https://www.8bitcn.com/r/radix/<name>.json with the
// default `@8bitcn` URL template, so it needs no components.json setup.
// registry.json keeps those items as `legacy-<name>`, and
// `@8bitcn/legacy-<name>` keeps working as an alias. Everything people see
// says "Radix UI", not "legacy".
//
// The Radix UI versions are deprecated (Q30): they stay for one release cycle
// and are removed in the release after next. Every legacy-<name> description
// in registry.json ends with RADIX_DEPRECATION, and the install switch shows
// it when Radix UI is picked.

export const UI_LIBRARIES = ["ui-sdk", "radix"] as const;

export type UiLibrary = (typeof UI_LIBRARIES)[number];

export const DEFAULT_UI_LIBRARY: UiLibrary = "ui-sdk";

export const UI_LIBRARY_LABELS: Record<UiLibrary, string> = {
  "ui-sdk": "UI SDK",
  radix: "Radix UI",
};

export const RADIX_PATH = "radix";

export const RADIX_DEPRECATION =
  "Deprecated: removed in the release after next; installed files keep working.";

export const MIGRATION_DOC = "/docs/migration-ui-sdk";

const RADIX_PREFIX = `${RADIX_PATH}/`;
const LEGACY_PREFIX = "legacy-";

/** The name to put after `@8bitcn/` in `shadcn add`: `dialog` or `radix/dialog`. */
export function registryItemName(name: string, ui: UiLibrary): string {
  return ui === "radix" ? `${RADIX_PREFIX}${name}` : name;
}

/** The registry.json item that serves a requested name: `radix/dialog` → `legacy-dialog`. */
export function sourceItemName(requested: string): string {
  return requested.startsWith(RADIX_PREFIX)
    ? `${LEGACY_PREFIX}${requested.slice(RADIX_PREFIX.length)}`
    : requested;
}

/** `legacy-dialog` → `dialog`; `null` for items that aren't a Radix UI version. */
export function radixBaseName(itemName: string): string | null {
  return itemName.startsWith(LEGACY_PREFIX)
    ? itemName.slice(LEGACY_PREFIX.length)
    : null;
}

/** Names of the items that have a Radix UI version, from registry.json items. */
export function radixItemNames(items: readonly { name: string }[]): string[] {
  return items
    .map((item) => radixBaseName(item.name))
    .filter((name): name is string => name !== null);
}

interface PresentableItem {
  name: string;
}

/**
 * The item under the name it was requested by: a Radix UI version is served
 * as `radix/<name>` when asked for that way. Its "Radix UI" title and
 * description are in registry.json itself.
 */
export function presentRegistryItem<T extends PresentableItem>(
  item: T,
  requested: string = item.name
): T {
  return radixBaseName(item.name) !== null && requested.startsWith(RADIX_PREFIX)
    ? { ...item, name: requested }
    : item;
}
