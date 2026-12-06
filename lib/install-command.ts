import { registryItemName, type UiLibrary } from "@/lib/registry-variants";

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const;

export type PackageManager = (typeof PACKAGE_MANAGERS)[number];

export const DEFAULT_PACKAGE_MANAGER: PackageManager = "pnpm";

const RUNNERS: Record<PackageManager, string> = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
};

/** `pnpm dlx shadcn@latest add @8bitcn/radix/dialog` and friends. */
export function installCommand(
  packageManager: PackageManager,
  packageName: string,
  ui: UiLibrary
): string {
  return `${RUNNERS[packageManager]} shadcn@latest add @8bitcn/${registryItemName(packageName, ui)}`;
}
