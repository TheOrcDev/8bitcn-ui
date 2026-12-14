// Usage notes for coding agents, from one source: docs/agent-guide/usage.json.
//
// When the registry serves components/ui/8bit/<name>.tsx for a component
// listed there, it adds a header comment after the file's first statement
// ("use client" or the first import): the import line, a working example
// and a few notes, so an agent that opens the installed file has what it
// needs in the first lines. The shadcn CLI drops a comment at the very top of
// the files it transforms, and keeps one there. The repo's files have no
// header; the item's `docs` in registry.json is the same example on one line.
//
// The import line and the "also exports" list come from the file's own
// exports, and every component tag in an example must be exported by the
// file (or by the files in `also`, or named in `imports`), so a header can't
// name a part that doesn't exist (lib/usage-header.test.ts builds them all).
import { readFileSync } from "node:fs";
import { join } from "node:path";

import navItems from "@/config/nav-items.generated.json";
import usage from "@/docs/agent-guide/usage.json";

export interface UsageEntry {
  also?: string[];
  imports?: string[];
  notes?: string[];
  use: string;
}

export const USAGE: Record<string, UsageEntry> = usage.components;

const COMPONENT_DIR = "components/ui/8bit";
const IMPORT_BASE = "@/components/ui/8bit";
const GUIDE_TARGET = "components/ui/8bit/AGENTS.md";
const DOCS_URL = "/docs/components/";

// The header block wherever it sits: at the start of a line, up to its close.
const HEADER_BLOCK = /(?<=^|\n)\/\*\*\n \* 8bitcn [\s\S]*?\n \*\/\n/;
// "use client"; or the first import (multi-line too), ending its line.
const FIRST_STATEMENT =
  /^(?:["']use client["'];|import\b[^;]*?["'][^"'\n]*["'];)\n/;
const EXPORT_LIST = /export\s*\{([^}]*)\}/g;
const EXPORT_DECLARATION =
  /export\s+(?:async\s+)?(?:function|const|let|class)\s+([\w$]+)/g;
const TYPE_SPECIFIER = /^type\s+/;
const ALIAS_SEPARATOR = /\s+as\s+/;
const VARIANTS = /Variants$/;
const JSX_TAG = /<([A-Z][\w$]*)/g;
const IMPORTED_NAMES = /import\s+(?:type\s+)?([^"']+?)\s+from\s*["']/;
const IDENTIFIER = /[A-Za-z_$][\w$]*/g;
const LEADING_BLANK_LINE = /^\n/;
const COMPONENT_FILE = /^components\/ui\/8bit\/([\w-]+)\.tsx$/;

/** `[before, header, after]`: the file around its usage header ("" if none). */
export function splitUsageHeader(content: string): [string, string, string] {
  const match = HEADER_BLOCK.exec(content);
  if (!match) {
    return [content, "", ""];
  }
  let start = match.index;
  let end = start + match[0].length;
  if (content[end] === "\n") {
    end += 1;
  }
  if (content.slice(start - 2, start) === "\n\n") {
    start -= 1;
  }
  return [
    content.slice(0, start),
    content.slice(start, end),
    content.slice(end),
  ];
}

/** The file without its usage header. */
export function withoutUsageHeader(content: string): string {
  const [before, , after] = splitUsageHeader(content);
  return before + after;
}

/** The value names a file exports, in source order, without types. */
function exportsOf(source: string): string[] {
  const names: string[] = [];
  for (const [, list] of source.matchAll(EXPORT_LIST)) {
    for (const raw of list.split(",")) {
      const spec = raw.trim();
      if (spec && !TYPE_SPECIFIER.test(spec)) {
        names.push(spec.split(ALIAS_SEPARATOR).pop()?.trim() ?? spec);
      }
    }
  }
  for (const [, name] of source.matchAll(EXPORT_DECLARATION)) {
    names.push(name);
  }
  return [...new Set(names)];
}

function mentions(text: string, name: string): boolean {
  return new RegExp(`(?<![\\w$])${name.replace("$", "\\$")}(?![\\w$])`).test(
    text
  );
}

/** One file's import line for the names `use` mentions, and every name it exports. */
function importFrom(from: string, source: string, use: string) {
  const exported = exportsOf(source);
  const used = exported.filter((spec) => mentions(use, spec));
  const line =
    used.length > 0
      ? `import { ${used.join(", ")} } from "${IMPORT_BASE}/${from}";`
      : undefined;
  return { exported, line, used };
}

const readComponent = (name: string) =>
  readFileSync(join(process.cwd(), COMPONENT_DIR, `${name}.tsx`), "utf8");

/**
 * Components with a docs page to link to (icons has none), from the mobile
 * menu's generated list (scripts/nav-items.mjs). A static file, so a header
 * never depends on which files a deployment traced.
 */
export const DOCS_PAGES: ReadonlySet<string> = new Set(
  navItems.map((item) => item.url.slice(DOCS_URL.length))
);

/**
 * The header for one component, given its source. Throws when the example
 * names a part nothing exports.
 */
export function usageHeader(
  name: string,
  entry: UsageEntry,
  source: string,
  read: (name: string) => string = readComponent
): string {
  const own = importFrom(name, source, entry.use);
  const others = (entry.also ?? []).map((other) =>
    importFrom(other, read(other), entry.use)
  );
  const allowed = new Set([own, ...others].flatMap((file) => file.exported));
  for (const line of entry.imports ?? []) {
    const names = line.match(IMPORTED_NAMES)?.[1] ?? "";
    for (const [identifier] of names.matchAll(IDENTIFIER)) {
      allowed.add(identifier);
    }
  }
  for (const [, tag] of entry.use.matchAll(JSX_TAG)) {
    if (!allowed.has(tag)) {
      const files = [name, ...(entry.also ?? [])].join(", ");
      throw new Error(
        `usage.json: ${name}: no file in ${files} exports <${tag}>`
      );
    }
  }

  const importLines = [own, ...others]
    .map((file) => file.line)
    .filter((line): line is string => line !== undefined)
    .concat(entry.imports ?? []);
  const rest = own.exported.filter(
    (spec) => !(own.used.includes(spec) || VARIANTS.test(spec))
  );
  const lines = [
    `8bitcn ${name}. Usage (the install printed it too):`,
    "",
    ...importLines,
    "",
    ...entry.use.split("\n"),
    "",
    ...(rest.length > 0 ? [`Also exports: ${rest.join(", ")}.`] : []),
    ...(entry.notes ?? []).map((note) => `- ${note}`),
    DOCS_PAGES.has(name)
      ? `More: ${GUIDE_TARGET} (or https://8bitcn.com/docs/components/${name})`
      : `More: ${GUIDE_TARGET}`,
  ];
  const body = lines
    .map((line) => (line === "" ? " *" : ` * ${line}`))
    .join("\n");
  return `/**\n${body}\n */\n`;
}

/** `code` with `header` after its first statement, blank lines around it. */
function withHeader(code: string, header: string): string {
  const first = FIRST_STATEMENT.exec(code);
  if (!first) {
    return `${header}\n${code}`;
  }
  const rest = code.slice(first[0].length).replace(LEADING_BLANK_LINE, "");
  return `${first[0]}\n${header}\n${rest}`;
}

/**
 * A shipped file's content as installed: components/ui/8bit/<name>.tsx gets
 * its usage header when usage.json lists <name>, whichever item ships it
 * (blocks bundle button.tsx). Every other file, legacy/ copies included, is
 * served as it is.
 */
export function withUsageHeader(path: string, content: string): string {
  const name = path.match(COMPONENT_FILE)?.[1];
  const entry = name ? USAGE[name] : undefined;
  return name && entry
    ? withHeader(content, usageHeader(name, entry, content))
    : content;
}
