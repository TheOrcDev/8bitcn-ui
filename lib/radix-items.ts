// Server only: it bundles registry.json. Client code gets the answer as a prop.

import { radixItemNames } from "@/lib/registry-variants";
import registry from "@/registry.json";

const RADIX_ITEMS = new Set(radixItemNames(registry.items));

/** True when `@8bitcn/radix/<name>` installs a Radix UI version of the item. */
export function hasRadixVersion(name: string): boolean {
  return RADIX_ITEMS.has(name);
}
