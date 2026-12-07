/**
 * Writes config/nav-items.generated.json, the mobile menu's component links,
 * from the title in each content/docs/components/*.mdx frontmatter. Run
 * `node scripts/nav-items.mjs` after adding or renaming a component page;
 * scripts/nav-items.test.ts fails while the file is out of date.
 *
 * A JSON file, so the root layout's header doesn't load Fumadocs. The order
 * is the docs sidebar's: Fumadocs' default, by file path.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(root, "content/docs/components");
export const OUT = join(root, "config/nav-items.generated.json");

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---/;
const TITLE = /^title:\s*(["']?)(.+)\1\s*$/m;

/** @returns {{ title: string; url: string }[]} */
export function navComponents() {
  return readdirSync(DOCS)
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => `components/${file}`)
    .sort((a, b) => a.localeCompare(b))
    .map((path) => {
      const text = readFileSync(join(DOCS, "..", path), "utf8");
      const title = text.match(FRONTMATTER)?.[1].match(TITLE)?.[2];
      if (!title) {
        throw new Error(`content/docs/${path} has no title`);
      }
      return { title, url: `/docs/${path.slice(0, -".mdx".length)}` };
    });
}

export const navItemsJson = () =>
  `${JSON.stringify(navComponents(), null, 2)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(OUT, navItemsJson());
}
