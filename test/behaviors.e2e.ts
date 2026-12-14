import { execFileSync } from "node:child_process";
import { join } from "node:path";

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

interface BehaviorCase {
  name: string;
  previews: number;
  url: string;
}

const cases = JSON.parse(
  execFileSync(
    process.execPath,
    [join(root, "scripts/lib/helpers.mjs"), "--cases"],
    { encoding: "utf8" }
  )
) as BehaviorCase[];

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
