import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import registry from "@/registry.json";

export type RegistryEntry = (typeof registry.items)[number] & {
  css?: Record<string, unknown>;
  dependencies?: string[];
  docs?: string;
  registryDependencies?: string[];
};

export const registryItems = registry.items as RegistryEntry[];
export const legacyItems = registryItems.filter((i) =>
  i.name.startsWith("legacy-")
);
export const uiSdkItems = registryItems.filter(
  (i) => !i.name.startsWith("legacy-")
);

export const readRepoFile = (relPath: string): string =>
  readFileSync(join(process.cwd(), relPath), "utf8");

export const readRepoFileOrEmpty = (relPath: string): string => {
  const full = join(process.cwd(), relPath);
  return existsSync(full) ? readFileSync(full, "utf8") : "";
};

export function findRegistryItem(name: string): RegistryEntry {
  const found = registryItems.find((e) => e.name === name);
  if (!found) {
    throw new Error(`registry.json has no ${name}`);
  }
  return found;
}

export const loadRegistryItem = (name: string) => {
  const item = findRegistryItem(name);
  return {
    ...item,
    files: (item.files ?? []).map((f) => ({
      ...f,
      content: readRepoFile(f.path),
    })),
  };
};
