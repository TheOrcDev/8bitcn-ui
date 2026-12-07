import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { expect, test } from "@playwright/test";

import type { SpecResult } from "@/lib/behaviors/types";
import { expandDocSource } from "@/lib/expand-doc-source";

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
  const docPath = relative(docsDir, file)
    .split(sep)
    .join("/")
    .replace(MDX_EXT, "");
  const source = expandDocSource(readFileSync(file, "utf8"), docPath, docsDir);
  // How many previews of each name the page has, to wait for all of them.
  const counts = new Map<string, number>();
  for (const match of source.matchAll(PREVIEW_TAG)) {
    const name = match[1].match(NAME_ATTR)?.[1];
    if (name && withBehaviors.has(name) && (!only || only.includes(name))) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
    }
  }
  return [...counts].map(([name, previews]) => ({
    name,
    previews,
    url: docsUrl(file),
  }));
});

function failures(result: SpecResult) {
  return result.results
    .filter((row) => row.status === "failed")
    .map((row) => `${row.id}: ${row.message}`);
}

// Previews that show "today" (the calendar, the date picker) need the same
// day in every run, or their screenshots change at midnight. The clock starts
// here and keeps flowing, so timers and Date.now() deltas behave as usual.
const START_TIME = new Date("2026-12-05T12:00:00Z");

// Toasts last four seconds and stack at the viewport's corner, which can
// overlap a tall preview: whether one still shows depends on how fast the run
// went. Screenshots leave them out; the behaviors check them.
const SCREENSHOT = { stylePath: join(root, "test/screenshot.css") };

// Parts that move with the clock rather than with the behaviors: masked in
// that item's screenshots, so a slow or fast run can't change them.
// loading-screen fills its bar on a timer and rotates its tips every 3 s.
const TIMED_PARTS: Record<string, string[]> = {
  "loading-screen": [
    "div.max-w-md:has([role='progressbar'])",
    "p.animate-pulse",
  ],
};

for (const { name, previews, url } of cases) {
  test(`${name} behaviors on ${url}`, async ({ page }) => {
    await page.clock.install({ time: START_TIME });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(url);

    // Each preview card gets data-behavior-count once its behaviors file has
    // loaded. Wait until every preview the MDX has is on the page with one
    // (before hydration there are none, and "every" of nothing is true),
    // then walk the cards in page order.
    const cards = page.locator(`[data-behavior-preview="${name}"]`);
    await page.waitForFunction(
      ([preview, expected]) => {
        const found = Array.from(
          document.querySelectorAll<HTMLElement>("[data-behavior-preview]")
        ).filter((element) => element.dataset.behaviorPreview === preview);
        return (
          found.length >= expected &&
          found.every((element) => element.dataset.behaviorCount !== undefined)
        );
      },
      [name, previews] as const,
      { timeout: 20_000 }
    );

    const slug = url.slice(1).replaceAll("/", "-");
    const total = await cards.count();
    let ran = 0;
    for (let index = 0; index < total; index++) {
      const card = cards.nth(index);
      await card.scrollIntoViewIfNeeded();
      const title = (await card.locator("h2").first().textContent()) ?? "";
      const stage = card.locator(`section[aria-label="${title}"]`);
      const shot = {
        ...SCREENSHOT,
        mask: (TIMED_PARTS[name] ?? []).map((selector) =>
          stage.locator(selector)
        ),
      };
      // Every preview gets a "before" screenshot: for one with no behaviors
      // of its own (such as "Button variants") that is its visual check.
      await expect(stage).toHaveScreenshot(
        `${slug}-${name}-${index}-before.png`,
        shot
      );
      if ((await card.getAttribute("data-behavior-count")) === "0") {
        continue;
      }

      const result = await page.evaluate(
        ([preview, previewTitle]) =>
          window.__8bitcn?.behaviors?.run(preview, {
            includeCiOnly: true,
            title: previewTitle,
          }),
        [name, title] as const
      );

      expect(result, `run("${name}") returned nothing`).toBeTruthy();
      const spec = result as SpecResult;
      ran += spec.results.length;
      expect(failures(spec), `${title} (${url})`).toEqual([]);
      await expect(stage).toHaveScreenshot(
        `${slug}-${name}-${index}-after.png`,
        shot
      );
    }
    expect(ran, `no ${name} behaviors ran on ${url}`).toBeGreaterThan(0);
  });
}
