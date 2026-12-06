import { registryItemName, type UiLibrary } from "@/lib/registry-variants";

/** localStorage keys for the reader's picks, shared by every install command. */
export const PACKAGE_MANAGER_KEY = "8bitcn:package-manager";
export const UI_LIBRARY_KEY = "8bitcn:ui-library";

const ITEM_IN_COMMAND = /@8bitcn\/([a-z0-9-]+)(?=\s|$)/;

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

const ADD_COMMAND =
  /^(?:pnpm dlx|npx|yarn dlx|bunx --bun) shadcn@latest add @8bitcn\/([a-z0-9-]+)$/;

/**
 * A docs `shadcn add @8bitcn/<name>` command for the reader's package manager
 * and UI library. Commands of any other shape stay as written.
 */
export function commandForChoices(
  command: string,
  packageManager: PackageManager,
  ui: UiLibrary
): string {
  const name = command.trim().match(ADD_COMMAND)?.[1];
  return name ? installCommand(packageManager, name, ui) : command;
}

/** The registry item a `shadcn add @8bitcn/<name>` command installs, if any. */
export function commandItemName(command: string): string | null {
  return command.match(ITEM_IN_COMMAND)?.[1] ?? null;
}
