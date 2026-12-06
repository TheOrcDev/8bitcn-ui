// Which UI library an 8bitcn install uses, and how the registry serves each.
//
// `@8bitcn/<name>` installs the UI SDK version. Components that still have
// their Radix-era version also install it as `@8bitcn/radix/<name>`: the
// shadcn CLI turns that into https://www.8bitcn.com/r/radix/<name>.json with the
// default `@8bitcn` URL template, so it needs no components.json setup.
// registry.json keeps those items as `legacy-<name>` (made by
// scripts/apply-registry-patches.mjs), and `@8bitcn/legacy-<name>` keeps
// working as an alias. Everything people see says "Radix UI", not "legacy".

export const UI_LIBRARIES = ["ui-sdk", "radix"] as const;

export type UiLibrary = (typeof UI_LIBRARIES)[number];

export const DEFAULT_UI_LIBRARY: UiLibrary = "ui-sdk";

export const UI_LIBRARY_LABELS: Record<UiLibrary, string> = {
  "ui-sdk": "UI SDK",
  radix: "Radix UI",
};

export const RADIX_PATH = "radix";

const RADIX_PREFIX = `${RADIX_PATH}/`;
const LEGACY_PREFIX = "legacy-";

const LEGACY_TITLE = / \(legacy ([\w-]+)\)$/;
const LEGACY_DESCRIPTION =
  /\.? ?([\w-]+?)(?:-based)? version kept for one release cycle; prefer @8bitcn\/([\w-]+)\.$/;
const LEGACY_DOCS =
  /The ([\w-]+) version stays available as @8bitcn\/legacy-([\w-]+)/g;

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

/**
 * "Radix UI" for the Radix version; the Radix-era library names itself where
 * it isn't Radix (calendar's react-day-picker): "Radix UI, react-day-picker".
 */
function radixLabel(library: string): string {
  const label = UI_LIBRARY_LABELS.radix;
  return library === "Radix" ? label : `${label}, ${library}`;
}

interface PresentableItem {
  description?: string;
  docs?: string;
  name: string;
  title?: string;
}

/**
 * The item as people see it: "Radix UI" wording instead of "legacy", and the
 * `@8bitcn/radix/<name>` syntax in every install hint. Pass the requested
 * name so `radix/dialog` is served under that name.
 */
export function presentRegistryItem<T extends PresentableItem>(
  item: T,
  requested: string = item.name
): T {
  const presented = { ...item };
  if (radixBaseName(item.name) !== null) {
    presented.name = requested.startsWith(RADIX_PREFIX) ? requested : item.name;
    if (item.title) {
      presented.title = item.title.replace(
        LEGACY_TITLE,
        (_match, library: string) => ` (${radixLabel(library)})`
      );
    }
    if (item.description) {
      presented.description = item.description.replace(
        LEGACY_DESCRIPTION,
        (_match, library: string, name: string) =>
          `. ${library === "Radix" ? "Radix UI version" : `Radix UI version (${library})`}; @8bitcn/${name} installs the UI SDK version.`
      );
    }
  }

  if (item.docs) {
    presented.docs = item.docs.replace(
      LEGACY_DOCS,
      (_match, library: string, name: string) =>
        `The ${library === "Radix" ? UI_LIBRARY_LABELS.radix : library} version stays available as @8bitcn/${RADIX_PREFIX}${name}`
    );
  }

  return presented;
}
