// Makes a served item install the same way in every shadcn style and with
// any import alias.
//
// Three shadcn 4.13 CLI behaviors break 8bitcn files on install:
//
// 1. In a Base UI style (`base-*`, the default `base-nova`), it turns every
//    `<X asChild><Y /></X>` in registry:ui / registry:component files into
//    `<X render={<Y />}>`. Right for shadcn's own parts, wrong for the 8bit
//    and UI SDK components, which take `asChild` (the 8bit Button has no
//    `render` prop). A file that passes `asChild` only to those is served as
//    `registry:file`, which the CLI writes as is. A file that passes it to a
//    shadcn part the item doesn't ship (`@/components/ui/sidebar`, installed
//    through `registryDependencies`) keeps its type, so the CLI rewrites it
//    for the project's style.
// 2. In every style, it resolves an `@/` import by file name among all the
//    files it installs, preferring `.tsx` to `.ts` before the exact path, so
//    `@/components/ui/8bit/primitives/sidebar` (a .ts) becomes
//    `@/components/ui/8bit/blocks/sidebar`. Imports of files the item ships
//    are served as relative paths, which the CLI leaves alone.
// 3. It rewrites `@/` to the project's aliases only in the files it
//    transforms, never in `registry:file` files. So a `registry:file` file
//    gets every `@/` import as a relative path too: `@/lib/utils` from
//    `components/ui/8bit/dialog.tsx` becomes `../../../lib/utils`. The CLI
//    writes every file with a plain `target` under the project root (`src/`
//    when the project has one), which is where the default `@/*` alias
//    points, so the relative path names the same file whatever the alias is
//    called (`@/`, `~/`, `#/`). The other files keep `@/lib/utils`, which the
//    CLI maps to the project's `utils` alias.
import { dirname, posix } from "node:path";

import { splitUsageHeader } from "@/lib/usage-header";

const ALIAS_IMPORT = /(from\s+|import\s*\(\s*|import\s+)(["'])@\/([^"']+)\2/g;
const SOURCE_FILE = /\.(?:tsx?|jsx?)$/;
const RESOLVE_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js"];
/** `<Name` or `<Name.Part` in JSX or a type argument; the props follow. */
const ELEMENT_START = /<([A-Z][\w$]*(?:\.[\w$]+)*)/g;
const AS_CHILD_PROP = /(?:^|\s)asChild(?=[\s=/>]|$)/;
const IMPORT_STATEMENT =
  /import\s+(?:type\s+)?([\w$*{][^;"']*?)\s+from\s*["']([^"']+)["']/g;
const NAMESPACE_BINDING = /\*\s*as\s+([\w$]+)/;
const NAMED_BINDINGS = /\{([^}]*)\}/;
const DEFAULT_BINDING = /^([\w$]+)\s*(?:,|$)/;
const TYPE_MODIFIER = /^type\s+/;
const ALIAS_SEPARATOR = /\s+as\s+/;
/** shadcn's own parts, which install in the project's style. */
const SHADCN_PART = /^@\/components\/ui\/[a-z0-9-]+$/;
const ALIAS_PREFIX = "@/";
/** Targets the CLI doesn't write under the project root: `~/x`, `@ui/x`. */
const NON_ROOT_TARGET = /^[~@]/;
const QUOTES = new Set(['"', "'", "`"]);

export interface StyleSafeFile {
  content: string;
  path: string;
  target?: string;
  type: string;
}

export interface StyleSafeItem {
  files: StyleSafeFile[];
}

function targetOf(file: StyleSafeFile): string {
  return file.target ?? file.path;
}

function withoutExtension(path: string): string {
  return path.replace(SOURCE_FILE, "");
}

/** Every shipped file by its `path` and by its `target`, which can differ. */
function indexFiles(files: readonly StyleSafeFile[]) {
  const byPath = new Map<string, StyleSafeFile>();
  for (const file of files) {
    byPath.set(file.path, file);
    if (file.target && !byPath.has(file.target)) {
      byPath.set(file.target, file);
    }
  }
  return byPath;
}

/** `components/ui/8bit/primitives/sidebar` → the shipped file it names, if any. */
function shippedFile(
  path: string,
  byPath: Map<string, StyleSafeFile>
): StyleSafeFile | undefined {
  for (const candidate of [
    path,
    ...RESOLVE_EXTENSIONS.map((extension) => `${path}${extension}`),
    ...RESOLVE_EXTENSIONS.map((extension) => `${path}/index${extension}`),
  ]) {
    const file = byPath.get(candidate);
    if (file) {
      return file;
    }
  }
  return;
}

function relativeFrom(from: StyleSafeFile, to: string): string {
  const relative = posix.relative(dirname(targetOf(from)), to);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/** The index after a type argument at `index` (`<T>` in `<Comp<T> asChild>`). */
function skipTypeArguments(content: string, index: number): number {
  if (content[index] !== "<") {
    return index;
  }
  let angles = 0;
  let next = index;
  do {
    if (content[next] === "<") {
      angles++;
    } else if (content[next] === ">") {
      angles--;
    }
    next++;
  } while (angles > 0 && next < content.length);
  return next;
}

/** The index of the quote that closes the string opened at `index`. */
function stringEnd(content: string, index: number): number {
  const quote = content[index];
  let next = index + 1;
  while (next < content.length && content[next] !== quote) {
    next += content[next] === "\\" ? 2 : 1;
  }
  return next;
}

/**
 * The props text of the opening tag that starts at `start` (just after the
 * element name), without the `{…}` expressions and strings in it, so an
 * arrow function's `>` or a `"asChild"` string doesn't end or fool it.
 */
function openingTagProps(content: string, start: number): string {
  let props = "";
  let braces = 0;
  for (
    let index = skipTypeArguments(content, start);
    index < content.length;
    index++
  ) {
    const char = content[index];
    if (QUOTES.has(char)) {
      index = stringEnd(content, index);
    } else if (char === "{" || char === "}") {
      braces += char === "{" ? 1 : -1;
    } else if (braces === 0) {
      if (char === ">") {
        break;
      }
      props += char;
    }
  }
  return props;
}

/** The element names (`Dialog` for `Dialog.Trigger`) that get `asChild`. */
function asChildElements(content: string): string[] {
  const elements: string[] = [];
  for (const match of content.matchAll(ELEMENT_START)) {
    const props = openingTagProps(content, match.index + match[0].length);
    if (AS_CHILD_PROP.test(props)) {
      elements.push(match[1].split(".")[0]);
    }
  }
  return elements;
}

/** Where each name a file imports comes from: default, named and namespace. */
export function importSources(content: string): Map<string, string> {
  const sources = new Map<string, string>();
  for (const [, clause, source] of content.matchAll(IMPORT_STATEMENT)) {
    const namespace = NAMESPACE_BINDING.exec(clause);
    if (namespace) {
      sources.set(namespace[1], source);
    }
    const named = NAMED_BINDINGS.exec(clause);
    for (const part of named ? named[1].split(",") : []) {
      const local = part
        .trim()
        .replace(TYPE_MODIFIER, "")
        .split(ALIAS_SEPARATOR)
        .pop();
      if (local) {
        sources.set(local, source);
      }
    }
    const fallback = DEFAULT_BINDING.exec(clause.trim());
    if (fallback) {
      sources.set(fallback[1], source);
    }
  }
  return sources;
}

/**
 * Which `asChild` elements in a file are shadcn parts the CLI installs in the
 * project's style, and which are 8bit, UI SDK or shipped files that keep
 * `asChild`. `isShipped` says whether the item itself ships an `@/` import.
 */
export function asChildKinds(
  content: string,
  isShipped: (specifier: string) => boolean = () => false
): { kept: string[]; shadcn: string[] } {
  const sources = importSources(content);
  const kinds = { kept: [] as string[], shadcn: [] as string[] };
  for (const element of asChildElements(content)) {
    const source = sources.get(element) ?? "";
    const isShadcnPart = SHADCN_PART.test(source) && !isShipped(source);
    (isShadcnPart ? kinds.shadcn : kinds.kept).push(element);
  }
  return kinds;
}

/**
 * True when the file passes `asChild` only to 8bit, UI SDK or shipped
 * components, so the CLI's Base UI rewrite must not touch it.
 */
export function needsVerbatimAsChild(
  content: string,
  isShipped?: (specifier: string) => boolean
): boolean {
  const { kept, shadcn } = asChildKinds(content, isShipped);
  return kept.length > 0 && shadcn.length === 0;
}

/** The item with relative imports where the CLI can't map them, and asChild kept. */
export function styleSafeItem<T extends StyleSafeItem>(item: T): T {
  const byPath = indexFiles(item.files);
  const isShipped = (specifier: string) =>
    specifier.startsWith(ALIAS_PREFIX) &&
    shippedFile(specifier.slice(ALIAS_PREFIX.length), byPath) !== undefined;

  const files = item.files.map((file) => {
    if (!SOURCE_FILE.test(file.path)) {
      return file;
    }
    // The usage header's example isn't code: leave it as written.
    const [before, header, after] = splitUsageHeader(file.content);
    // Classify on the source as written: its imports name shadcn parts.
    const type = needsVerbatimAsChild(before + after, isShipped)
      ? "registry:file"
      : file.type;
    const rootRelative =
      type === "registry:file" && !NON_ROOT_TARGET.test(targetOf(file));
    const relativeImports = (code: string) =>
      code.replace(
        ALIAS_IMPORT,
        (match, keyword: string, quote: string, rest: string) => {
          const imported = shippedFile(rest, byPath);
          if (imported && imported !== file) {
            const to = withoutExtension(targetOf(imported));
            return `${keyword}${quote}${relativeFrom(file, to)}${quote}`;
          }
          return rootRelative
            ? `${keyword}${quote}${relativeFrom(file, rest)}${quote}`
            : match;
        }
      );

    const content = relativeImports(before) + header + relativeImports(after);
    return { ...file, content, type };
  });

  return { ...item, files };
}
