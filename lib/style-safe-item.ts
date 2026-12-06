// Makes a served UI SDK item install the same way in every shadcn style.
//
// Two shadcn 4.13 CLI rewrites break 8bitcn files on install:
//
// 1. In a Base UI style (`base-*`, the default `base-nova`), it turns every
//    `<X asChild><Y /></X>` in registry:ui / registry:component files into
//    `<X render={<Y />}>`. Right for shadcn's own parts, wrong for the 8bit
//    and UI SDK components, which take `asChild` (the 8bit Button has no
//    `render` prop). A file that passes `asChild` only to those is served as
//    `registry:file`, which the CLI writes as is. A file that passes it to a
//    shadcn part (`@/components/ui/sidebar`) keeps its type, so the CLI
//    rewrites it for the project's style.
// 2. In every style, it resolves an `@/` import by file name among all the
//    files it installs, preferring `.tsx` to `.ts` before the exact path, so
//    `@/components/ui/8bit/primitives/sidebar` (a .ts) becomes
//    `@/components/ui/8bit/blocks/sidebar`. Imports of files the item ships
//    are served as relative paths, which the CLI leaves alone (and which work
//    with any import alias).
//
// It also pins the few dependencies whose latest major the files don't
// support yet to the range this repo builds with.
import { dirname, posix } from "node:path";

import packageJson from "@/package.json";

const ALIAS_IMPORT = /(from\s+|import\s+)(["'])@\/([^"']+)\2/g;
const SOURCE_FILE = /\.(?:tsx?|jsx?)$/;
const RESOLVE_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js"];
/** `<Name ...asChild` in JSX: the element that gets `asChild`. */
const AS_CHILD_ELEMENT = /<([A-Z][\w.]*)\b[^<>]*?\basChild\b/g;
const NAMED_IMPORT =
  /import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const DEFAULT_IMPORT = /import\s+(\w+)\s+from\s*["']([^"']+)["']/g;
const ALIAS_SEPARATOR = /\s+as\s+/;
/** shadcn's own parts, which install in the project's style. */
const SHADCN_PART = /^@\/components\/ui\/[a-z0-9-]+$/;

/** Unversioned dependencies whose latest major breaks the shipped files. */
const PINNED_DEPENDENCIES = ["@tanstack/react-table"] as const;

const REPO_RANGES: Record<string, string | undefined> =
  packageJson.dependencies;

export interface StyleSafeFile {
  content: string;
  path: string;
  target?: string;
  type: string;
}

export interface StyleSafeItem {
  dependencies?: string[];
  files: StyleSafeFile[];
}

function targetOf(file: StyleSafeFile): string {
  return file.target ?? file.path;
}

function withoutExtension(path: string): string {
  return path.replace(SOURCE_FILE, "");
}

/** `@/components/ui/8bit/primitives/sidebar` → the shipped file it names, if any. */
function shippedFile(
  specifier: string,
  byPath: Map<string, StyleSafeFile>
): StyleSafeFile | undefined {
  for (const candidate of [
    specifier,
    ...RESOLVE_EXTENSIONS.map((extension) => `${specifier}${extension}`),
    ...RESOLVE_EXTENSIONS.map((extension) => `${specifier}/index${extension}`),
  ]) {
    const file = byPath.get(candidate);
    if (file) {
      return file;
    }
  }
  return;
}

function relativeImport(from: StyleSafeFile, to: StyleSafeFile): string {
  const relative = posix.relative(
    dirname(targetOf(from)),
    withoutExtension(targetOf(to))
  );
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/** Where each name a file imports comes from. */
function importSources(content: string): Map<string, string> {
  const sources = new Map<string, string>();
  for (const match of content.matchAll(NAMED_IMPORT)) {
    for (const part of match[1].split(",")) {
      const local = part.trim().split(ALIAS_SEPARATOR).pop();
      if (local) {
        sources.set(local, match[2]);
      }
    }
  }
  for (const match of content.matchAll(DEFAULT_IMPORT)) {
    sources.set(match[1], match[2]);
  }
  return sources;
}

/**
 * True when the file passes `asChild` only to 8bit or UI SDK components, so
 * the CLI's Base UI rewrite must not touch it.
 */
export function needsVerbatimAsChild(content: string): boolean {
  const elements = [...content.matchAll(AS_CHILD_ELEMENT)].map(
    (match) => match[1].split(".")[0]
  );
  if (elements.length === 0) {
    return false;
  }
  const sources = importSources(content);
  return elements.every(
    (element) => !SHADCN_PART.test(sources.get(element) ?? "")
  );
}

function pinDependencies(dependencies: string[]): string[] {
  return dependencies.map((spec) => {
    const pinned = PINNED_DEPENDENCIES.find((name) => name === spec);
    const range = pinned ? REPO_RANGES[pinned] : undefined;
    return range ? `${spec}@${range}` : spec;
  });
}

/** The item with relative imports between its own files and asChild kept. */
export function styleSafeItem<T extends StyleSafeItem>(item: T): T {
  const byPath = new Map(item.files.map((file) => [file.path, file]));

  const files = item.files.map((file) => {
    if (!SOURCE_FILE.test(file.path)) {
      return file;
    }
    const content = file.content.replace(
      ALIAS_IMPORT,
      (match, keyword: string, quote: string, rest: string) => {
        const imported = shippedFile(rest, byPath);
        return imported && imported !== file
          ? `${keyword}${quote}${relativeImport(file, imported)}${quote}`
          : match;
      }
    );
    return {
      ...file,
      content,
      // Classify on the source as written: its imports name shadcn parts.
      type: needsVerbatimAsChild(file.content) ? "registry:file" : file.type,
    };
  });

  return {
    ...item,
    ...(item.dependencies
      ? { dependencies: pinDependencies(item.dependencies) }
      : {}),
    files,
  };
}
