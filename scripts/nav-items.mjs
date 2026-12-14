/**
 * Writes config/nav-items.generated.json, the mobile menu's component links
 * (and lib/usage-header.ts's list of docs pages), from the title in each
 * content/docs/components/*.mdx frontmatter. Run
 * `node scripts/nav-items.mjs` after adding or renaming a component page;
 * scripts/nav-items.test.ts fails while the file is out of date.
 *
 * A JSON file, so the root layout's header doesn't load Fumadocs. The order
 * is the docs sidebar's: by file path, with the "en" locale (lib/source.ts).
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(root, "content/docs/components");
export const OUT = join(root, "config/nav-items.generated.json");

const LINE_BREAK = /\r?\n/;
const TITLE = /^title:(.*)$/;
const QUOTED = /^"(.*)"$|^'(.*)'$/;
const STRAY_QUOTE = /^["']|["']$/;

/**
 * The `title` between the opening and closing `---` lines, quoted or not,
 * trimmed. Throws when it's missing, blank or has unmatched quotes.
 */
export function frontmatterTitle(text, file = "page") {
  const lines = text.split(LINE_BREAK);
  const end = lines.findIndex((line, i) => i > 0 && line.trimEnd() === "---");
  const fields =
    lines[0].trimEnd() === "---" && end > 0 ? lines.slice(1, end) : [];
  const raw =
    fields
      .map((line) => line.match(TITLE)?.[1])
      .find((v) => v !== undefined)
      ?.trim() ?? "";
  const quoted = raw.match(QUOTED);
  const title = quoted ? (quoted[1] ?? quoted[2]) : raw;
  if (!title.trim() || (!quoted && STRAY_QUOTE.test(title))) {
    throw new Error(`${file} has no valid frontmatter title`);
  }
  return title;
}

/** @returns {{ title: string; url: string }[]} */
export function navComponents() {
  return readdirSync(DOCS)
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => `components/${file}`)
    .sort((a, b) => a.localeCompare(b, "en")) // the same in every locale
    .map((path) => ({
      title: frontmatterTitle(
        readFileSync(join(DOCS, "..", path), "utf8"),
        `content/docs/${path}`
      ),
      url: `/docs/${path.slice(0, -".mdx".length)}`,
    }));
}

export const navItemsJson = () =>
  `${JSON.stringify(navComponents(), null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, navItemsJson());
}
