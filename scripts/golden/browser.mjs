// Browser captures for scripts/golden/snapshot.mjs, with Playwright's Chromium.
//
//   dom/<path>.html            post-hydration DOM of every page (1440 px, light)
//   dom/_mobile-menu.html      the mobile menu, opened (390 px)
//   dom/_docs-sidebar.html     the docs sidebar on /docs/components/button
//   dom/_blocks-sidebar.html   the blocks sidebar on /docs/blocks/authentication
//   vars/<theme>-<mode>.json   computed custom properties of <body>, per theme
//
// With screenshots on:
//   screens/<width>-<mode>/<path>.png        every page, full page, 1440 and 390
//   screens/<width>-<mode>/_mobile-menu.png  the opened mobile menu
//   themes/<theme>-<mode>/<path>.png         /themes and 3 docs pages, 21 themes
//
// Each page gets a fresh context with a paused fake clock, seeded Math.random and the
// live GitHub data (star count, contributors) masked, and is scrolled to the end and back so lazy
// previews render. Screenshots only compare on the machine that took them.
import { chromium } from "@playwright/test";

import { maskLiveDataInPage, normalizeHtml, pagePath } from "./normalize.mjs";
import { mapLimit } from "./shared.mjs";

const CONCURRENCY = 6;
const NAV_TIMEOUT_MS = 60_000;
const FIXED_TIME = new Date("2026-01-15T12:00:00Z");
const STEP_MS = 100;
const SETTLE_STEPS = 10;
const REAL_PAUSE_MS = 100;
const IMAGE_POLLS = 50;
const MODES = ["light", "dark"];
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const DESKTOP = WIDTHS[0];
const MOBILE = WIDTHS[1];
const THEME_PAGES = [
  "/themes",
  "/docs/components/button",
  "/docs/components/card",
  "/docs/components/health-bar",
];
const SIDEBARS = [
  { file: "dom/_docs-sidebar.html", path: "/docs/components/button" },
  { file: "dom/_blocks-sidebar.html", path: "/docs/blocks/authentication" },
];
const THEME_VALUE = /^\s+\w+: "([\w-]+)",$/gm;
const THEME_BLOCK = /export const Theme = \{([\s\S]*?)\} as const;/;

// Runs in the page before any of its scripts.
// Math.random becomes a seeded Park–Miller generator: same sequence each load.
function pageSetup() {
  let seed = 1;
  Math.random = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (seed - 1) / 2_147_483_646;
  };
}

const openBrowsers = new Set();
// Set by closeBrowsers(): no browser launches and no job starts after it.
let closing = false;

/** Closes any browser still open; for signal handlers. */
export async function closeBrowsers() {
  closing = true;
  await Promise.all([...openBrowsers].map((browser) => browser.close()));
  openBrowsers.clear();
}

/** Theme ids from lib/themes.ts, in declaration order. */
export function themeIds(themesSource) {
  const block = THEME_BLOCK.exec(themesSource)?.[1] ?? "";
  const ids = [...block.matchAll(THEME_VALUE)].map(([, id]) => id);
  if (ids.length === 0) {
    throw new Error(
      'no themes found in lib/themes.ts (expected `export const Theme = { Name: "id", … } as const`): update themeIds() in scripts/golden/browser.mjs'
    );
  }
  return ids;
}

async function openPage(browser, { origin, viewport, mode }) {
  const context = await browser.newContext({
    viewport,
    colorScheme: mode,
    reducedMotion: "reduce",
  });
  // Other origins (avatars, analytics) fail the same way on every run.
  await context.route(
    (url) => url.origin !== origin,
    (route) => route.abort()
  );
  // The header's star count would call GitHub on every page load (rate
  // limits) and could land after the mask; answer it like a failed fetch.
  await context.route(`${origin}/api/github-stars`, (route) =>
    route.fulfill({ json: { stars: null } })
  );
  // Timers, rAF and Date run on a paused fake clock that only moves in the
  // fixed steps below, so timer-driven UI (blinking text, progress bars,
  // games) is in the same state on every run.
  await context.clock.install({ time: FIXED_TIME });
  await context.clock.pauseAt(FIXED_TIME);
  await context.addInitScript(pageSetup);
  const page = await context.newPage();
  page.setDefaultTimeout(NAV_TIMEOUT_MS);
  return { context, page };
}

/** Moves the fake clock in fixed steps, letting real work settle between. */
async function advance(page, steps, stepMs = STEP_MS) {
  for (let i = 0; i < steps; i += 1) {
    await page.clock.runFor(stepMs);
    await page.waitForLoadState("networkidle");
  }
}

const pageHeight = (page) =>
  page.evaluate(() => document.documentElement.scrollHeight);

/** Waits (in real time) until every <img> has loaded or failed. */
async function imagesDone(page) {
  for (let i = 0; i < IMAGE_POLLS; i += 1) {
    const pending = await page.evaluate(
      () => [...document.images].filter((img) => !img.complete).length
    );
    if (pending === 0) {
      return;
    }
    await page.waitForTimeout(REAL_PAUSE_MS);
  }
}

/**
 * Load, scroll to the end and back so every lazy preview loads, and wait
 * until nothing is pending. Scroll observers run in real time, so each step
 * gets a short real pause before the fake clock moves.
 */
async function load(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await advance(page, SETTLE_STEPS);
  const viewport = page.viewportSize().height;
  for (let y = viewport; y < (await pageHeight(page)); y += viewport) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(REAL_PAUSE_MS);
    await advance(page, 1);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(REAL_PAUSE_MS);
  await advance(page, SETTLE_STEPS);
  await imagesDone(page);
  await page.evaluate(() => document.fonts.ready);
  await advance(page, 2);
  await page.evaluate(maskLiveDataInPage);
}

async function waitForTheme(page, theme, mode) {
  await page.waitForFunction(
    ([id, dark]) =>
      document.body.classList.contains(`theme-${id}`) &&
      document.documentElement.classList.contains("dark") === dark,
    [theme, mode === "dark"]
  );
}

/** Waits for the finite animations under `selector` to end. */
async function animationsDone(page, selector) {
  await page
    .locator(selector)
    .first()
    .evaluate(async (el) => {
      const finite = el
        .getAnimations({ subtree: true })
        .filter(
          (a) =>
            a.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY
        );
      await Promise.all(finite.map((a) => a.finished.catch(() => null)));
    });
}

const screenshot = (page, fullPage) =>
  page.screenshot({ fullPage, animations: "disabled", caret: "hide" });

const readVars = () => {
  const style = getComputedStyle(document.body);
  const names = [...style].filter((name) => name.startsWith("--"));
  return Object.fromEntries(
    names.toSorted().map((name) => [name, style.getPropertyValue(name).trim()])
  );
};

const outerHtml = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.outerHTML);

// Job builders: each returns [label, run] pairs; `c` is the capture context.

function domJobs(c) {
  return c.paths.map((path) => [
    `dom ${path}`,
    () =>
      c.withPage({ viewport: DESKTOP, mode: "light" }, async (page) => {
        await load(page, c.base + path);
        c.save(
          `dom/${pagePath(path)}.html`,
          c.normalize(await page.content(), path)
        );
        const sidebar = SIDEBARS.find((entry) => entry.path === path);
        if (sidebar) {
          const html = await outerHtml(page, '[data-slot="sidebar"]');
          c.save(sidebar.file, c.normalize(html));
        }
      }),
  ]);
}

function screenJobs(c) {
  return WIDTHS.flatMap((viewport) =>
    MODES.flatMap((mode) =>
      c.paths.map((path) => [
        `screen ${viewport.width} ${mode} ${path}`,
        () =>
          c.withPage({ viewport, mode }, async (page) => {
            await load(page, c.base + path);
            c.save(
              `screens/${viewport.width}-${mode}/${pagePath(path)}.png`,
              await screenshot(page, true)
            );
          }),
      ])
    )
  );
}

function mobileMenuJobs(c) {
  // The DOM is captured in light; dark is only needed for screenshots.
  const modes = c.parts.screens ? MODES : ["light"];
  return modes.map((mode) => [
    `mobile menu ${mode}`,
    () =>
      c.withPage({ viewport: MOBILE, mode }, async (page) => {
        await load(page, `${c.base}/`);
        await page.getByRole("button", { name: "Open navigation" }).click();
        await page.locator('[role="dialog"]').waitFor();
        await advance(page, SETTLE_STEPS);
        await animationsDone(page, '[role="dialog"]');
        if (c.parts.dom && mode === "light") {
          const html = await outerHtml(page, '[role="dialog"]');
          c.save("dom/_mobile-menu.html", c.normalize(html));
        }
        if (c.parts.screens) {
          c.save(
            `screens/${MOBILE.width}-${mode}/_mobile-menu.png`,
            await screenshot(page, false)
          );
        }
      }),
  ]);
}

function themeVarJobs(c) {
  return c.themes.flatMap((theme) =>
    MODES.map((mode) => [
      `vars ${theme} ${mode}`,
      () =>
        c.withPage({ viewport: DESKTOP, mode }, async (page) => {
          await page.goto(`${c.base}/themes?theme=${theme}`, {
            waitUntil: "load",
          });
          await advance(page, SETTLE_STEPS);
          await waitForTheme(page, theme, mode);
          const vars = await page.evaluate(readVars);
          c.save(
            `vars/${theme}-${mode}.json`,
            `${JSON.stringify(vars, null, 2)}\n`
          );
        }),
    ])
  );
}

function themeScreenJobs(c) {
  return c.themes.flatMap((theme) =>
    MODES.flatMap((mode) =>
      THEME_PAGES.map((path) => [
        `theme ${theme} ${mode} ${path}`,
        () =>
          c.withPage({ viewport: DESKTOP, mode }, async (page) => {
            await load(page, `${c.base}${path}?theme=${theme}`);
            await waitForTheme(page, theme, mode);
            c.save(
              `themes/${theme}-${mode}/${pagePath(path)}.png`,
              await screenshot(page, true)
            );
          }),
      ])
    )
  );
}

/**
 * Captures the browser parts into `save(relPath, data)`.
 * `parts.dom`: DOM, menu, sidebars and theme variables; `parts.screens`: PNGs.
 */
export async function captureBrowser({
  base,
  paths,
  themes,
  parts,
  cssHashes,
  save,
  errors,
}) {
  const { origin } = new URL(base);
  // snapshot.mjs handles signals (it closes this browser, then cleans up),
  // so Playwright must not exit the process on its own.
  if (closing) {
    return 0;
  }
  const browser = await chromium.launch({
    handleSIGINT: false,
    handleSIGTERM: false,
    handleSIGHUP: false,
  });
  if (closing) {
    // A signal arrived while it launched.
    await browser.close();
    return 0;
  }
  openBrowsers.add(browser);
  const c = {
    base,
    paths,
    themes,
    parts,
    save,
    normalize: (html, path) => normalizeHtml(html, path, cssHashes),
    // Each job opens its own context so no state leaks between captures.
    withPage: async (options, fn) => {
      const { context, page } = await openPage(browser, { ...options, origin });
      try {
        await fn(page);
      } finally {
        await context.close();
      }
    },
  };
  const jobs = [
    ...(parts.dom ? domJobs(c) : []),
    ...(parts.screens ? screenJobs(c) : []),
    ...mobileMenuJobs(c),
    ...(parts.dom ? themeVarJobs(c) : []),
    ...(parts.screens ? themeScreenJobs(c) : []),
  ];
  try {
    await mapLimit(jobs, CONCURRENCY, async ([label, fn]) => {
      if (closing) {
        return;
      }
      try {
        await fn();
      } catch (error) {
        errors.push(`${label}: ${error.message.split("\n")[0]}`);
      }
    });
  } finally {
    openBrowsers.delete(browser);
    await browser.close();
  }
  return jobs.length;
}
