// Usage notes for coding agents, from one source: docs/agent-guide/usage.json.
//
// For every component listed there, scripts/apply-registry-patches.mjs
// (`pnpm registry:patch`) writes:
//
// - a header comment near the top of components/ui/8bit/<name>.tsx: the
//   import line, a working example and a few notes, so an agent that opens
//   the file has what it needs in the first lines. It goes after the file's
//   first statement ("use client" or the first import): the shadcn CLI drops
//   a comment at the very top of the files it transforms, and keeps one there;
// - the registry item's `docs`: the example on one line, which the shadcn
//   CLI prints after the install;
// - and ships docs/agent-guide/AGENTS.md as components/ui/8bit/AGENTS.md
//   with every item that installs a file with a header.
//
// The import line and the "also exports" list come from the file's own
// exports, and every component tag in an example must be exported by the
// file (or by the files in `also`, or named in `imports`), so a header can't
// name a part that doesn't exist. `--check` fails when a header is stale.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const USAGE_PATH = "docs/agent-guide/usage.json";
export const GUIDE_PATH = "docs/agent-guide/AGENTS.md";
export const GUIDE_TARGET = "components/ui/8bit/AGENTS.md";
export const GUIDE_ITEM = "agent-guide";
const COMPONENT_DIR = "components/ui/8bit";
const IMPORT_BASE = "@/components/ui/8bit";
const KNOWN_KEYS = new Set(["use", "also", "imports", "notes"]);

// The header block wherever it sits: at the start of a line, up to its close.
const HEADER_BLOCK = /(?<=^|\n)\/\*\*\n \* 8bitcn [\s\S]*?\n \*\/\n/;
const HEADER_END = "\n */\n";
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
const LINE_BREAK_INDENT = /\n\s*/g;
const COMMENT_CLOSE = "*/";
const LEADING_BLANK_LINE = /^\n/;

export function loadUsage(root) {
  const usage = JSON.parse(readFileSync(join(root, USAGE_PATH), "utf8"));
  for (const [name, entry] of Object.entries(usage.components)) {
    for (const key of Object.keys(entry)) {
      if (!KNOWN_KEYS.has(key)) {
        throw new Error(`${USAGE_PATH}: ${name}: unknown key "${key}"`);
      }
    }
    const text = [entry.use, ...(entry.notes ?? [])].join("\n");
    if (typeof entry.use !== "string" || entry.use.trim() === "") {
      throw new Error(`${USAGE_PATH}: ${name}: "use" must be an example`);
    }
    if (text.includes(COMMENT_CLOSE)) {
      throw new Error(`${USAGE_PATH}: ${name}: no "*/" in a header`);
    }
  }
  return usage.components;
}

export function componentPath(name) {
  return `${COMPONENT_DIR}/${name}.tsx`;
}

/** The value names a file exports, in source order, without types. */
export function exportsOf(source) {
  const names = [];
  for (const [, list] of source.matchAll(EXPORT_LIST)) {
    for (const raw of list.split(",")) {
      const spec = raw.trim();
      if (spec && !TYPE_SPECIFIER.test(spec)) {
        names.push(spec.split(ALIAS_SEPARATOR).pop().trim());
      }
    }
  }
  for (const [, name] of source.matchAll(EXPORT_DECLARATION)) {
    names.push(name);
  }
  return [...new Set(names)];
}

/**
 * `[before, header, after]`: the file around its usage header, the header
 * with the blank lines it brought (lib/usage-header.ts does the same in TS).
 */
export function splitHeader(source) {
  const match = HEADER_BLOCK.exec(source);
  if (!match) {
    return [source, "", ""];
  }
  let start = match.index;
  let end = start + match[0].length;
  if (source[end] === "\n") {
    end += 1;
  }
  if (source.slice(start - 2, start) === "\n\n") {
    start -= 1;
  }
  return [source.slice(0, start), source.slice(start, end), source.slice(end)];
}

/** The file without its usage header. */
export function withoutHeader(source) {
  const [before, , after] = splitHeader(source);
  return before + after;
}

/** `code` with `header` after its first statement, blank lines around it. */
function withHeader(code, header) {
  const first = FIRST_STATEMENT.exec(code);
  if (!first) {
    return `${header}\n${code}`;
  }
  const rest = code.slice(first[0].length).replace(LEADING_BLANK_LINE, "");
  return `${first[0]}\n${header}\n${rest}`;
}

function mentions(text, name) {
  return new RegExp(`(?<![\\w$])${name.replace("$", "\\$")}(?![\\w$])`).test(
    text
  );
}

/** One file's import line for the names `use` mentions, and every name it exports. */
function importFrom(root, from, use) {
  const path = join(root, componentPath(from));
  if (!existsSync(path)) {
    throw new Error(`${USAGE_PATH}: no ${componentPath(from)}`);
  }
  const exported = exportsOf(withoutHeader(readFileSync(path, "utf8")));
  const used = exported.filter((spec) => mentions(use, spec));
  const line =
    used.length > 0
      ? `import { ${used.join(", ")} } from "${IMPORT_BASE}/${from}";`
      : undefined;
  return { exported, line, used };
}

/** Builds the header for one component; throws when the example names a part nothing exports. */
export function headerFor(root, name, entry) {
  const own = importFrom(root, name, entry.use);
  const others = (entry.also ?? []).map((other) =>
    importFrom(root, other, entry.use)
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
        `${USAGE_PATH}: ${name}: no file in ${files} exports <${tag}>`
      );
    }
  }

  const importLines = [own, ...others]
    .map((file) => file.line)
    .filter(Boolean)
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
    `More: ${GUIDE_TARGET} (or https://8bitcn.com/docs/components/${name})`,
  ];
  const body = lines
    .map((line) => (line === "" ? " *" : ` * ${line}`))
    .join("\n");
  return `/**\n${body}${HEADER_END}`;
}

/** The item's `docs`: where to import from and the example on one line. */
export function docsFor(name, entry) {
  const example = entry.use.replace(LINE_BREAK_INDENT, " ").trim();
  return `${IMPORT_BASE}/${name}: ${example}`;
}

/**
 * Writes (or with `check`, compares) the header of every listed component.
 * Returns the paths that were out of date.
 */
export function syncHeaders(root, usage, { check = false } = {}) {
  const stale = [];
  for (const [name, entry] of Object.entries(usage)) {
    const path = join(root, componentPath(name));
    if (!existsSync(path)) {
      throw new Error(`${USAGE_PATH}: no ${componentPath(name)}`);
    }
    const current = readFileSync(path, "utf8");
    const next = withHeader(
      withoutHeader(current),
      headerFor(root, name, entry)
    );
    if (next !== current) {
      stale.push(componentPath(name));
      if (!check) {
        writeFileSync(path, next);
      }
    }
  }
  return stale;
}
