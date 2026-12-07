import { promises as fs } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { Registry, RegistryItem } from "shadcn/schema";

import { withRadixParts } from "@/lib/radix-item";
import {
  presentRegistryItem,
  radixBaseName,
  radixItemNames,
  registryItemName,
  sourceItemName,
} from "@/lib/registry-variants";
import { styleSafeItem } from "@/lib/style-safe-item";
import { withUsageHeader } from "@/lib/usage-header";

const readRegistry = async (): Promise<Registry> => {
  const registryPath = join(process.cwd(), "registry.json");
  const registryContent = await readFile(registryPath, "utf-8");
  return JSON.parse(registryContent) as Registry;
};

/**
 * One registry item with its files' contents, as the shadcn CLI expects, or
 * `null` when registry.json has no such item. `radix/<name>` serves the
 * item's Radix UI version (`legacy-<name>`), with its own Radix shadcn parts
 * so it installs in any shadcn style. 8bit component files get their usage
 * header (lib/usage-header.ts). Every item then gets the fixes in
 * lib/style-safe-item.ts for the same reason, and so its `registry:file`
 * files work with any import alias.
 */
export const buildPackage = async (packageName: string) => {
  const registry = await readRegistry();
  const sourceName = sourceItemName(packageName);

  const packageItem = registry.items.find(
    (item: RegistryItem) => item.name === sourceName
  );

  if (!packageItem) {
    return null;
  }

  // Read file contents for each file in the package
  const filesWithContent = await Promise.all(
    (packageItem.files ?? []).map(async (file) => {
      const filePath = join(process.cwd(), file.path);
      const content = await fs.readFile(filePath, "utf-8");

      return {
        ...file,
        content: withUsageHeader(file.path, content),
      };
    })
  );

  const served = {
    ...presentRegistryItem(packageItem, packageName),
    files: filesWithContent,
  };

  return {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    ...styleSafeItem(
      radixBaseName(packageItem.name) === null ? served : withRadixParts(served)
    ),
  };
};

/**
 * The registry index. Radix UI versions are listed under the name people
 * install them by, `radix/<name>`, with "Radix UI" wording; their old
 * `legacy-<name>` names still install but aren't listed twice.
 */
export const buildRegistry = async (): Promise<Registry> => {
  const registry = await readRegistry();

  return {
    ...registry,
    items: registry.items.map((item) => {
      const base = radixBaseName(item.name);
      return base === null
        ? presentRegistryItem(item)
        : presentRegistryItem(item, registryItemName(base, "radix"));
    }),
  };
};

// registry.json and the files it lists only change with a deploy, so the
// served JSON is cached for as long as the deployment lives. The requested
// name is the cache key: `dialog`, `radix/dialog` and `legacy-dialog` are
// separate entries. `pnpm dev` skips the cache so edits show up at once.
const isDev = process.env.NODE_ENV === "development";

async function cachedPackage(packageName: string) {
  "use cache";
  cacheLife("max");
  return await buildPackage(packageName);
}

async function cachedRegistry() {
  "use cache";
  cacheLife("max");
  return await buildRegistry();
}

export const getPackage = (packageName: string) =>
  isDev ? buildPackage(packageName) : cachedPackage(packageName);

export const getRegistry = () => (isDev ? buildRegistry() : cachedRegistry());

export const getAllPackageNames = async () => {
  const registry = await readRegistry();

  return registry.items.map((item: RegistryItem) => item.name);
};

/** Components that also install as `radix/<name>`. */
export const getRadixPackageNames = async () => {
  const registry = await readRegistry();

  return radixItemNames(registry.items);
};
