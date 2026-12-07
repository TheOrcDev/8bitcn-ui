import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DOCS_DIR = join(process.cwd(), "content/docs");
const FRONTMATTER_BLOCK = /^(---\r?\n)([\s\S]*?)(\r?\n---(?:\r?\n|$))/;
const INTERNAL_FM_LINE = /^(?:registry|install|imports|card):/;
const FM_KEY_VALUE = /^([A-Za-z0-9_-]+):\s*(.*)$/;
const QUOTED_VALUE = /^["'](.*)["']$/;
const IMPORT_START = /^import\s/;
const PREVIEW_ELEMENT =
  /<ComponentPreview\b([\s\S]*?)>([\s\S]*?)<\/ComponentPreview>/;
const ATTR_NAME = /\bname="([^"]+)"/;
const ATTR_TITLE = /\btitle="([^"]+)"/;
const ATTR_FULL_PAGE = /\bfullPageHref="([^"]+)"/;
const BLOCK_IMPORT_LINE =
  /^import\s+(\w+)\s+from\s+"@\/components\/ui\/8bit\/blocks\/([^"]+)";$/m;
const BLOCK_GRID_TAG =
  /<BlockGrid\b([^>]*?)(?:\s*\/>|>\n([\s\S]*?)\n<\/BlockGrid>)/g;
const CATEGORY_SHOWCASE_TAG = /<CategoryShowcase\b([^>]*?)\s*\/>/g;
const TAG_ATTR = /(\w+)="([^"]*)"/g;
const GENERATED_ALIAS = /^U[a-z]/;
const MDX_EXT = /\.mdx$/;
const LEADING_NL = /^\r?\n/;
const TRAILING_NL = /\r?\n$/;
const LEADING_NLS = /^\n*/;

const COPY_IMPORT =
  'import CopyCommandButton from "@/components/copy-command-button";';
const INSTALL_IMPORT =
  'import InstallationCommands from "@/components/installation-commands";';
const PREVIEW_IMPORT =
  'import ComponentPreview from "@/components/component-preview";';
const BOILERPLATE_IMPORTS: readonly [string, string][] = [
  ["<CopyCommandButton", COPY_IMPORT],
  ["<InstallationCommands", INSTALL_IMPORT],
  ["<ComponentPreview", PREVIEW_IMPORT],
];

export const BLOCK_GRID_CLASS =
  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 my-6";
export const BLOCK_CARD_CLASS =
  "block p-4 border-2 border-border hover:border-primary hover:bg-accent/50 transition-colors";
export const BLOCK_CARD_TITLE_CLASS = "font-bold mb-1";
export const BLOCK_CARD_DESC_SM_CLASS = "text-sm text-muted-foreground";
export const BLOCK_CARD_DESC_XS_CLASS = "text-xs text-muted-foreground";

const COPY_WRAPPER_FIRST =
  "flex flex-col md:flex-row items-center justify-end gap-2 mb-2";
const COPY_WRAPPER_NEXT =
  "mt-10 flex flex-col md:flex-row items-center justify-end gap-2 mb-2";
const COPY_WRAPPER_FULL_PAGE =
  "mt-10 mb-2 flex flex-col items-center justify-end gap-2 md:flex-row";

export interface DocMeta {
  card?: string;
  imports?: string;
  install?: boolean;
  registry?: string;
  title?: string;
}

export interface GridCard {
  description: string;
  href: string;
  size: "sm" | "xs";
  title: string;
}

export interface ShowcaseItem {
  body: string;
  copyWrapperClass: string;
  fullPageHref?: string;
  importLine: string;
  name: string;
  previewId: string;
  title: string;
}

const leafCache = new Map<string, { meta: DocMeta; raw: string }>();

function parseDocMeta(raw: string) {
  const match = FRONTMATTER_BLOCK.exec(raw);
  if (!match) {
    return { body: raw, fm: null, meta: {} as DocMeta };
  }
  const lines = match[2].split("\n");
  const meta: DocMeta = {};
  for (const line of lines) {
    const kv = FM_KEY_VALUE.exec(line);
    if (!kv) {
      continue;
    }
    const trimmed = kv[2].trim();
    const quoted = QUOTED_VALUE.exec(trimmed);
    const val = quoted ? quoted[1] : trimmed;
    if (kv[1] === "install") {
      meta.install = val !== "false";
    } else if (
      kv[1] === "title" ||
      kv[1] === "registry" ||
      kv[1] === "imports" ||
      kv[1] === "card"
    ) {
      meta[kv[1]] = val;
    }
  }
  return {
    body: raw.slice(match[0].length),
    fm: { prefix: match[1], lines, suffix: match[3] },
    meta,
  };
}

function readLeaf(docPath: string, docsDir = DOCS_DIR) {
  const key = `${docsDir}:${docPath}`;
  if (process.env.NODE_ENV === "production") {
    const cached = leafCache.get(key);
    if (cached) {
      return cached;
    }
  }
  const raw = readFileSync(join(docsDir, `${docPath}.mdx`), "utf8");
  const parsed = { raw, meta: parseDocMeta(raw).meta };
  if (process.env.NODE_ENV === "production") {
    leafCache.set(key, parsed);
  }
  return parsed;
}

function parseCardField(card: string, fallbackTitle: string) {
  const isXs = card.startsWith("xs:");
  const rest = isXs ? card.slice(3) : card;
  const sep = rest.indexOf(" | ");
  return {
    title: sep === -1 ? fallbackTitle : rest.slice(0, sep),
    description: sep === -1 ? rest : rest.slice(sep + 3),
    size: (isXs ? "xs" : "sm") as "sm" | "xs",
  };
}

function slugToPascal(slug: string): string {
  return slug
    .split("-")
    .map((p) => (p ? p[0].toUpperCase() + p.slice(1) : ""))
    .join("");
}

function extractBlockId(raw: string, slug: string) {
  const rawId = BLOCK_IMPORT_LINE.exec(raw)?.[1] ?? slugToPascal(slug);
  const id = GENERATED_ALIAS.test(rawId) ? slugToPascal(slug) : rawId;
  return {
    rawId,
    id,
    importLine: `import ${id} from "@/components/ui/8bit/blocks/${slug}";`,
  };
}

function parseTagAttrs(src: string): Record<string, string> {
  return Object.fromEntries(
    [...src.matchAll(TAG_ATTR)].map((m) => [m[1], m[2]])
  );
}

function listDirSlugs(dir: string, docsDir = DOCS_DIR): string[] {
  return readdirSync(join(docsDir, dir))
    .filter((f) => MDX_EXT.test(f) && f !== "index.mdx")
    .map((f) => f.replace(MDX_EXT, ""))
    .toSorted((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function resolveBlockGridCards(
  options: { dir?: string; exclude?: string; slugs?: string },
  docsDir = DOCS_DIR
): GridCard[] {
  const excluded = new Set(
    options.exclude ? options.exclude.split(",").map((s) => s.trim()) : []
  );
  let docPaths: string[] = [];
  if (options.slugs) {
    docPaths = options.slugs.split(",").map((entry) => {
      const s = entry.trim();
      return s.includes("/") || !options.dir ? s : `${options.dir}/${s}`;
    });
  } else if (options.dir) {
    docPaths = listDirSlugs(options.dir, docsDir)
      .filter((s) => !excluded.has(s))
      .map((s) => `${options.dir}/${s}`);
  }
  return docPaths.map((docPath) => {
    const { meta } = readLeaf(docPath, docsDir);
    if (!meta.card) {
      throw new Error(
        `Missing "card:" frontmatter in content/docs/${docPath}.mdx (required by <BlockGrid>; add "card:" or exclude it explicitly)`
      );
    }
    return {
      href: `/docs/${docPath}`,
      ...parseCardField(meta.card, meta.title ?? docPath),
    };
  });
}

function resolveShowcaseLeaf(
  dir: string,
  slug: string,
  index: number,
  docsDir: string
): ShowcaseItem {
  const docPath = `${dir}/${slug}`;
  const { raw, meta } = readLeaf(docPath, docsDir);
  const { rawId, id, importLine } = extractBlockId(raw, slug);
  const preview = PREVIEW_ELEMENT.exec(raw);
  const attrs = preview?.[1] ?? "";
  const name = ATTR_NAME.exec(attrs)?.[1] ?? slug;
  const fullPageHref = ATTR_FULL_PAGE.exec(attrs)?.[1];
  const leafTitle = ATTR_TITLE.exec(attrs)?.[1];
  const rawBody = (preview?.[2] ?? `\n  <${id} />\n`)
    .replace(LEADING_NL, "")
    .replace(TRAILING_NL, "");
  const body =
    rawId === id ? rawBody : rawBody.replaceAll(`<${rawId}`, `<${id}`);

  let title = meta.title ?? leafTitle ?? slug;
  if (fullPageHref && leafTitle) {
    title = leafTitle;
  } else if (meta.card) {
    title = parseCardField(meta.card, meta.title ?? slug).title;
  }

  let copyWrapperClass = COPY_WRAPPER_NEXT;
  if (index === 0) {
    copyWrapperClass = COPY_WRAPPER_FIRST;
  } else if (fullPageHref) {
    copyWrapperClass = COPY_WRAPPER_FULL_PAGE;
  }

  return {
    name,
    title,
    fullPageHref,
    previewId: `${docPath}#0`,
    importLine,
    body,
    copyWrapperClass,
  };
}

export function resolveCategoryShowcase(
  options: { dir: string; importOrder?: string; slugs?: string },
  docsDir = DOCS_DIR
): { importLines: string[]; items: ShowcaseItem[] } {
  const slugs = options.slugs
    ? options.slugs.split(",").map((s) => s.trim())
    : listDirSlugs(options.dir, docsDir);
  const items = slugs.map((slug, i) =>
    resolveShowcaseLeaf(options.dir, slug, i, docsDir)
  );
  const bySlug = new Map(items.map((item) => [item.name, item]));
  const order = options.importOrder
    ? options.importOrder.split(",").map((s) => s.trim())
    : slugs;
  const importLines = order.map(
    (slug) =>
      bySlug.get(slug)?.importLine ??
      extractBlockId(readLeaf(`${options.dir}/${slug}`, docsDir).raw, slug)
        .importLine
  );
  return { items, importLines };
}

function renderCopyBlock(pkg: string, cls = COPY_WRAPPER_FIRST): string {
  const cmd = `pnpm dlx shadcn@latest add @8bitcn/${pkg}`;
  return `<div className="${cls}">\n  <CopyCommandButton\n    copyCommand="${cmd}"\n    command="${cmd}"\n  />\n</div>`;
}

function renderBlockGridRaw(cards: GridCard[], format: string, tail?: string) {
  const lines = cards.map((c) => {
    const dc =
      c.size === "xs" ? BLOCK_CARD_DESC_XS_CLASS : BLOCK_CARD_DESC_SM_CLASS;
    const h = `<h4 className="${BLOCK_CARD_TITLE_CLASS}">${c.title}</h4>`;
    const p = `<p className="${dc}">${c.description}</p>`;
    if (format === "inline") {
      return `  <a href="${c.href}" className="${BLOCK_CARD_CLASS}">${h}${p}</a>`;
    }
    const open =
      format === "multiline"
        ? `  <a\n    href="${c.href}"\n    className="${BLOCK_CARD_CLASS}"\n  >`
        : `  <a href="${c.href}" className="${BLOCK_CARD_CLASS}">`;
    return `${open}\n    ${h}\n    ${p}\n  </a>`;
  });
  return [
    `<div className="${BLOCK_GRID_CLASS}">`,
    ...lines,
    ...(tail ? [tail] : []),
    "</div>",
  ].join("\n");
}

function renderShowcaseRaw(
  options: { dir: string; importOrder?: string; slugs?: string },
  docsDir: string
): string {
  const { items, importLines } = resolveCategoryShowcase(options, docsDir);
  const blocks = [[COPY_IMPORT, PREVIEW_IMPORT, ...importLines].join("\n")];
  for (const item of items) {
    blocks.push(renderCopyBlock(item.name, item.copyWrapperClass));
    const open = item.fullPageHref
      ? `<ComponentPreview\n  fullPageHref="${item.fullPageHref}"\n  title="${item.title}"\n  name="${item.name}"\n>`
      : `<ComponentPreview title="${item.title}" name="${item.name}">`;
    blocks.push(`${open}\n${item.body}\n</ComponentPreview>`);
  }
  return blocks.join("\n\n");
}

function nextNonBlank(lines: string[], from: number): number {
  let i = from;
  while (i < lines.length && lines[i].trim() === "") {
    i += 1;
  }
  return i;
}

function findImportBounds(lines: string[]) {
  const start = nextNonBlank(lines, 0);
  if (start >= lines.length || !IMPORT_START.test(lines[start])) {
    return null;
  }
  let end = start;
  let inMulti = false;
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (inMulti) {
      end = i;
      inMulti = !line.includes(" from ");
      i += 1;
    } else if (IMPORT_START.test(line)) {
      end = i;
      inMulti = !(line.includes(" from ") || line.trimEnd().endsWith(";"));
      i += 1;
    } else if (line.trim() === "") {
      const next = nextNonBlank(lines, i + 1);
      if (next >= lines.length || !IMPORT_START.test(lines[next])) {
        break;
      }
      i = next;
    } else {
      break;
    }
  }
  return { start, end };
}

export function expandLeafBody(
  body: string,
  docPath: string,
  meta: DocMeta
): string {
  if (
    !(docPath.startsWith("components/") || docPath.startsWith("blocks/")) ||
    docPath.endsWith("/index")
  ) {
    return body;
  }
  const pkg = meta.registry ?? docPath.split("/").at(-1) ?? "";
  let out = body;

  if (!out.includes("<CopyCommandButton")) {
    const lines = out.split("\n");
    const bounds = findImportBounds(lines);
    if (bounds) {
      const before = lines.slice(0, bounds.end + 1).join("\n");
      const after = lines
        .slice(bounds.end + 1)
        .join("\n")
        .replace(LEADING_NLS, "");
      out = `${before}\n\n${renderCopyBlock(pkg)}\n\n${after}`;
    }
  }

  if (
    meta.install !== false &&
    out.includes("\n\n## Usage") &&
    !out.includes("## Installation")
  ) {
    out = out.replace(
      "\n\n## Usage",
      `\n\n## Installation\n\n---\n\n<InstallationCommands packageName="${pkg}" />\n\n## Usage`
    );
  }

  const missing = BOILERPLATE_IMPORTS.filter(
    ([tag, imp]) => out.includes(tag) && !out.includes(imp)
  ).map(([, imp]) => imp);
  if (missing.length > 0) {
    const lines = out.split("\n");
    const bounds = findImportBounds(lines);
    if (bounds) {
      lines.splice(
        meta.imports === "top" ? bounds.start : bounds.end + 1,
        0,
        ...missing
      );
      out = lines.join("\n");
    }
  }
  return out;
}

export function expandDocSource(
  raw: string,
  docPath: string,
  docsDir = DOCS_DIR
): string {
  const { body, fm, meta } = parseDocMeta(raw);
  let out = expandLeafBody(body, docPath, meta);

  if (out.includes("<BlockGrid")) {
    out = out.replace(BLOCK_GRID_TAG, (_m, attrStr: string, tail?: string) => {
      const a = parseTagAttrs(attrStr);
      return renderBlockGridRaw(
        resolveBlockGridCards(
          { dir: a.dir, exclude: a.exclude, slugs: a.slugs },
          docsDir
        ),
        a.format ?? "default",
        tail
      );
    });
  }

  if (out.includes("<CategoryShowcase")) {
    out = out.replace(CATEGORY_SHOWCASE_TAG, (_m, attrStr: string) => {
      const a = parseTagAttrs(attrStr);
      return renderShowcaseRaw(
        { dir: a.dir, slugs: a.slugs, importOrder: a.importOrder },
        docsDir
      );
    });
  }

  if (!fm) {
    return out;
  }
  const publicFm = fm.lines
    .filter((line) => !INTERNAL_FM_LINE.test(line))
    .join("\n");
  return `${fm.prefix}${publicFm}${fm.suffix}${out}`;
}
