import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { expect, test } from "@playwright/test";

import type { SpecResult } from "@/lib/behaviors/types";

// One test per docs page and preview name that has a behaviors file. Each
// test opens the built docs page and calls window.__8bitcn.behaviors.run(),
// which plays the behaviors in the real Test player, so "CI passes" and "the
// Test button passes" mean the same thing.
//
//   pnpm test:behaviors                       every item
//   BEHAVIORS_ITEMS=dialog pnpm test:behaviors  one item (or -g dialog)

const root = process.cwd();
const docsDir = join(root, "content/docs");
const behaviorsDir = join(root, "behaviors");
const SUFFIX = ".behaviors.ts";
const PREVIEW_TAG = /<ComponentPreview\b([^>]*)>/g;
const NAME_ATTR = /\bname="([^"]+)"/;
const PREVIEW_ATTR = /\bpreview:\s*["'`]([^"'`]+)["'`]/;
const MDX_EXT = /\.mdx$/;
const INDEX_SEGMENT = /\/index$/;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return walk(path);
    }
    return entry.name.endsWith(".mdx") ? [path] : [];
  });
}

function previewNamesWithBehaviors() {
  return new Set(
    readdirSync(behaviorsDir)
      .filter((file) => file.endsWith(SUFFIX))
      .map((file) => {
        const source = readFileSync(join(behaviorsDir, file), "utf8");
        return source.match(PREVIEW_ATTR)?.[1] ?? file.slice(0, -SUFFIX.length);
      })
  );
}

function docsUrl(file: string) {
  const path = relative(docsDir, file)
    .split(sep)
    .join("/")
    .replace(MDX_EXT, "")
    .replace(INDEX_SEGMENT, "");
  return path === "index" ? "/docs" : `/docs/${path}`;
}

const only = process.env.BEHAVIORS_ITEMS?.split(",")
  .map((name) => name.trim())
  .filter(Boolean);
const withBehaviors = previewNamesWithBehaviors();

const cases = walk(docsDir).flatMap((file) => {
  const source = readFileSync(file, "utf8");
  const names = new Set<string>();
  for (const match of source.matchAll(PREVIEW_TAG)) {
    const name = match[1].match(NAME_ATTR)?.[1];
    if (name && withBehaviors.has(name) && (!only || only.includes(name))) {
      names.add(name);
    }
  }
  return [...names].map((name) => ({ name, url: docsUrl(file) }));
});

function failures(result: SpecResult) {
  return result.results
    .filter((row) => row.status === "failed")
    .map((row) => `${row.id}: ${row.message}`);
}

for (const { name, url } of cases) {
  test(`${name} behaviors on ${url}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(url);

    // Previews register once their behaviors file has loaded.
    await page.waitForFunction(
      (preview) =>
        window.__8bitcn?.behaviors
          ?.list()
          .some((entry) => entry.name === preview),
      name,
      { timeout: 20_000 }
    );
    const previews = await page.evaluate(
      (preview) =>
        window.__8bitcn?.behaviors
          ?.list()
          .filter((entry) => entry.name === preview) ?? [],
      name
    );

    const slug = url.slice(1).replaceAll("/", "-");
    for (const { index, title } of previews) {
      const card = page.locator(`[data-behavior-preview="${name}"]`).nth(index);
      await card.scrollIntoViewIfNeeded();
      const stage = card.locator(`section[aria-label="${title}"]`);
      await expect(stage).toHaveScreenshot(
        `${slug}-${name}-${index}-before.png`
      );

      const result = await page.evaluate(
        ([preview, at]) =>
          window.__8bitcn?.behaviors?.run(preview, {
            index: at,
            includeCiOnly: true,
          }),
        [name, index] as const
      );

      expect(result, `run("${name}") returned nothing`).toBeTruthy();
      const spec = result as SpecResult;
      expect(spec.results.length, `${title}: no behaviors ran`).toBeGreaterThan(
        0
      );
      expect(failures(spec), `${title} (${url})`).toEqual([]);

      await expect(stage).toHaveScreenshot(
        `${slug}-${name}-${index}-after.png`
      );
    }
  });
}
