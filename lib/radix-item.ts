// Builds the served `@8bitcn/radix/<name>` item so it installs the same way
// whatever the project's shadcn style.
//
// A Radix UI version wraps Radix-based shadcn parts (`@/components/ui/dialog`).
// Installed as plain registry dependencies they break in shadcn's default
// style (base-nova): the CLI installs the Base UI part instead, and rewrites
// `asChild` to Base UI's `render` in every registry:ui and registry:component
// file. So the item ships its own Radix parts, snapshotted from shadcn's
// new-york-v4 style (lib/radix-shadcn-parts.json, made by
// scripts/snapshot-radix-shadcn-parts.mjs), at components/ui/8bit/radix/, and
// every file as `registry:file`, which the CLI writes as is. The parts import
// each other as `@/components/ui/8bit/radix/<part>` here; styleSafeItem (in
// lib/package.ts) then serves every `@/` import of a `registry:file` file as a
// relative path, because the CLI doesn't map aliases in those files.
import snapshot from "@/lib/radix-shadcn-parts.json";

export const RADIX_PARTS_DIR = "components/ui/8bit/radix";

const RADIX_PARTS_IMPORT = "@/components/ui/8bit/radix/";
const UI_IMPORT = /(["'])@\/components\/ui\/([a-z0-9-]+)\1/g;
/** "../dialog" from a file installed in components/ui/8bit/ is ui/dialog too. */
const RELATIVE_UI_IMPORT = /(["'])\.\.\/([a-z0-9-]+)\1/g;
const EIGHT_BIT_FILE = /^components\/ui\/8bit\/[^/]+$/;
const BARE_IMPORT = /from\s+["']([^"'./@][^"']*|@[^"'/]+\/[^"'/]+)[^"']*["']/g;
const BARE_SHADCN_NAME = /^[a-z0-9-]+$/;
const SOURCE_FILE = /\.(?:tsx?|jsx?)$/;
/** Packages every React project already has. */
const PROVIDED = new Set(["react", "react-dom", "next"]);

interface SnapshotPart {
  content: string;
  dependencies: string[];
  imports: string[];
}

const PARTS: Record<string, SnapshotPart> = snapshot.parts;

export interface ServedFile {
  content: string;
  path: string;
  target?: string;
  type: string;
}

export interface ServedItem {
  dependencies?: string[];
  files: ServedFile[];
  registryDependencies?: string[];
}

/** Dependency name without its version: "react-day-picker@latest" → "react-day-picker". */
function depName(spec: string): string {
  const at = spec.lastIndexOf("@");
  return at > 0 ? spec.slice(0, at) : spec;
}

/** The package an import specifier belongs to: "@radix-ui/react-slot/x" → "@radix-ui/react-slot". */
function packageOf(specifier: string): string {
  const segments = specifier.split("/");
  return specifier.startsWith("@")
    ? segments.slice(0, 2).join("/")
    : segments[0];
}

/**
 * `@/components/ui/dialog` (or `../dialog` from components/ui/8bit/) →
 * `@/components/ui/8bit/radix/dialog`, for snapshotted parts.
 */
function pointAtRadixParts(file: ServedFile, imported: Set<string>): string {
  const toPart = (match: string, quote: string, part: string) => {
    if (!PARTS[part]) {
      return match;
    }
    imported.add(part);
    return `${quote}${RADIX_PARTS_IMPORT}${part}${quote}`;
  };
  const absolute = file.content.replace(UI_IMPORT, toPart);
  return EIGHT_BIT_FILE.test(file.target ?? file.path)
    ? absolute.replace(RELATIVE_UI_IMPORT, toPart)
    : absolute;
}

/** Every part the given parts import, transitively. */
function partClosure(start: Iterable<string>): string[] {
  const seen = new Set<string>();
  const queue = [...start];
  while (queue.length > 0) {
    const part = queue.shift() as string;
    if (seen.has(part) || !PARTS[part]) {
      continue;
    }
    seen.add(part);
    queue.push(...PARTS[part].imports);
  }
  return [...seen].sort();
}

function bareImports(content: string): string[] {
  return [...content.matchAll(BARE_IMPORT)]
    .map((match) => packageOf(match[1]))
    .filter((name) => !PROVIDED.has(name));
}

function mergeDependencies(lists: readonly string[][]): string[] {
  const byName = new Map<string, string>();
  for (const spec of lists.flat()) {
    if (!byName.has(depName(spec))) {
      byName.set(depName(spec), spec);
    }
  }
  return [...byName.values()];
}

/** The Radix UI item with its own Radix shadcn parts, ready to install anywhere. */
export function withRadixParts<T extends ServedItem>(item: T): T {
  const imported = new Set<string>();

  const ownFiles = item.files.map((file) => ({
    ...file,
    type: "registry:file",
    content: SOURCE_FILE.test(file.path)
      ? pointAtRadixParts(file, imported)
      : file.content,
  }));

  const partFiles = partClosure(imported).map((part) => {
    const path = `${RADIX_PARTS_DIR}/${part}.tsx`;
    return {
      path,
      type: "registry:file",
      target: path,
      content: PARTS[part].content.replaceAll(
        snapshot.importPrefix,
        RADIX_PARTS_IMPORT
      ),
    };
  });

  const files = [...ownFiles, ...partFiles];

  return {
    ...item,
    // The shadcn parts the item depended on now ship inside it.
    registryDependencies: (item.registryDependencies ?? []).filter(
      (dependency) => !BARE_SHADCN_NAME.test(dependency)
    ),
    dependencies: mergeDependencies([
      item.dependencies ?? [],
      ...partClosure(imported).map((part) => PARTS[part].dependencies),
      ...files.map((file) => bareImports(file.content)),
    ]),
    files,
  };
}
