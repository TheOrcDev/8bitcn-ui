import { promises as fs } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Registry, RegistryItem } from "shadcn/schema";

import { withRadixParts } from "@/lib/radix-item";
import {
  presentRegistryItem,
  radixBaseName,
  radixItemNames,
  sourceItemName,
} from "@/lib/registry-variants";
import { styleSafeItem } from "@/lib/style-safe-item";

const readRegistry = async (): Promise<Registry> => {
  const registryPath = join(process.cwd(), "registry.json");
  const registryContent = await readFile(registryPath, "utf-8");
  return JSON.parse(registryContent) as Registry;
};

/**
 * One registry item with its files' contents, as the shadcn CLI expects.
 * `radix/<name>` serves the item's Radix UI version (`legacy-<name>`), with
 * its own Radix shadcn parts so it installs in any shadcn style. Every other
 * item gets the fixes in lib/style-safe-item.ts for the same reason.
 */
export const getPackage = async (packageName: string) => {
  const registry = await readRegistry();
  const sourceName = sourceItemName(packageName);

  const packageItem = registry.items.find(
    (item: RegistryItem) => item.name === sourceName
  );

  if (!packageItem) {
    throw new Error(`Package ${packageName} not found in registry`);
  }

  // Read file contents for each file in the package
  const filesWithContent = await Promise.all(
    (packageItem.files ?? []).map(async (file) => {
      const filePath = join(process.cwd(), file.path);
      const content = await fs.readFile(filePath, "utf-8");

      return {
        ...file,
        content,
      };
    })
  );

  const served = {
    ...presentRegistryItem(packageItem, packageName),
    files: filesWithContent,
  };

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...(radixBaseName(packageItem.name) === null
      ? styleSafeItem(served)
      : withRadixParts(served)),
  };
};

/** The registry index, with "Radix UI" wording on the Radix UI versions. */
export const getRegistry = async (): Promise<Registry> => {
  const registry = await readRegistry();

  return {
    ...registry,
    items: registry.items.map((item) => presentRegistryItem(item)),
  };
};

export const getAllPackageNames = async () => {
  const registry = await readRegistry();

  return registry.items.map((item: RegistryItem) => item.name);
};

/** Components that also install as `radix/<name>`. */
export const getRadixPackageNames = async () => {
  const registry = await readRegistry();

  return radixItemNames(registry.items);
};
