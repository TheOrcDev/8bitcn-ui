import { expect, type Page, test } from "@playwright/test";

// The full-page Cloud Post 404 screensaver, in the built site: it takes over
// the viewport, animates, rests for reduced motion, pauses on a hidden tab,
// lets go of the page on the way home, and leaves the registry's JSON 404s
// alone.

const MISSING = "/this-page-does-not-exist";
const DOCS_MISSING = "/docs/this-page-does-not-exist";
const NOINDEX = /<meta name="robots" content="noindex/;
const HOME_URL = /\/$/;
const BACK_HOME = { name: "Back home" } as const;
// A colour only the scene chunk uses (its sparkles).
const SCENE_MARKER = "#fff6b0";

const canvas = (page: Page) => page.locator("canvas[data-scene=cloud-post]");
const pixels = (page: Page) =>
  canvas(page).evaluate((el) => (el as HTMLCanvasElement).toDataURL());

async function expectSiteVisible(page: Page) {
  await expect(page.locator("header").first()).toBeVisible();
  await expect(page.locator("footer").first()).toBeVisible();
  expect(
    await page.evaluate(() => getComputedStyle(document.body).visibility)
  ).toBe("visible");
}

test.describe("404 page", () => {
  test("server HTML: 404 status, heading, home link, noindex, no scene code", async ({
    request,
  }) => {
    const response = await request.get(MISSING);
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain("That address floated away.");
    expect(html).toContain('href="/"');
    expect(html).toMatch(NOINDEX);
    expect(html).toContain("<title>404 | 8bitcn/ui</title>");
    expect(html).toContain("data-taking-over");
    expect(html).not.toContain(SCENE_MARKER);
  });

  for (const path of ["/r/missing.json", "/r/radix/missing.json"]) {
    test(`registry ${path} stays a JSON 404`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(404);
      expect(response.headers()["content-type"]).toContain("application/json");
      expect(response.headers()["cache-control"]).toBe("no-store");
      const body = await response.json();
      expect(typeof body.error).toBe("string");
    });
  }

  test("takes over the whole viewport and keeps moving", async ({ page }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    await expect(page.locator("header").first()).toBeHidden();
    await expect(page.locator("footer").first()).toBeHidden();
    const viewport = page.viewportSize();
    const box = await page.locator("main[data-screensaver]").boundingBox();
    expect(box).toEqual({ x: 0, y: 0, ...viewport });

    const before = await pixels(page);
    await page.waitForTimeout(600);
    expect(await pixels(page)).not.toBe(before);
  });

  test("Tab reaches Back home, and the search shortcut stays shut", async ({
    page,
  }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", BACK_HOME)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+k");
    await page.waitForTimeout(300);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("other inline styles mentioning none don't end the takeover", async ({
    page,
  }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    // What a Radix dialog or a drag sets on the page.
    await page.evaluate(() => {
      document.documentElement.style.userSelect = "none";
      document.body.style.pointerEvents = "none";
      const parent = document.querySelector("main[data-screensaver]")
        ?.parentElement as HTMLElement | null;
      if (parent) {
        parent.style.pointerEvents = "none";
      }
    });
    await expect(page.locator("header").first()).toBeHidden();
    expect(
      await page.evaluate(() => getComputedStyle(document.body).visibility)
    ).toBe("hidden");
  });

  test("Back home shows a focus ring outside its pixel border", async ({
    page,
  }) => {
    await page.goto(MISSING);
    await page.keyboard.press("Tab");
    const home = page.getByRole("link", BACK_HOME);
    await expect(home).toBeFocused();
    await expect(home).toHaveCSS("outline-style", "solid");
    await expect(home).toHaveCSS("outline-offset", "8px");
  });

  test("pauses while the tab is hidden and resumes after", async ({ page }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    const setVisibility = (state: "hidden" | "visible") =>
      page.evaluate((next) => {
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => next,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);

    await setVisibility("hidden");
    await expect(canvas(page)).toHaveAttribute("data-state", "paused");
    const paused = await pixels(page);
    await page.waitForTimeout(400);
    expect(await pixels(page)).toBe(paused);
    await setVisibility("visible");
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
  });

  test("no layout shift while the scene loads", async ({ page }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    await page.waitForTimeout(500);
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              total += (entry as PerformanceEntry & { value: number }).value;
            }
          }).observe({ buffered: true, type: "layout-shift" });
          setTimeout(() => resolve(total), 100);
        })
    );
    expect(shift).toBe(0);
  });

  for (const path of [MISSING, DOCS_MISSING]) {
    test(`Back home from ${path} shows the whole homepage`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(canvas(page)).toHaveAttribute("data-state", "running");
      await page.getByRole("link", BACK_HOME).click();
      await expect(page).toHaveURL(HOME_URL);
      await expectSiteVisible(page);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("browser Back and Forward around a 404 keep the homepage visible", async ({
    page,
  }) => {
    await page.goto(DOCS_MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    await page.getByRole("link", BACK_HOME).click();
    await expect(page).toHaveURL(HOME_URL);
    await page.goBack();
    await expect(canvas(page)).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(HOME_URL);
    await expectSiteVisible(page);
  });

  test("healthy pages never download the scene", async ({ page }) => {
    const bodies: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.url().endsWith(".js")) {
        bodies.push(response.text().catch(() => ""));
      }
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(1500);
    const scripts = await Promise.all(bodies);
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.some((js) => js.includes(SCENE_MARKER))).toBe(false);
  });
});

test.describe("404 page on a phone", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 780 },
  });

  test("fits 360 px and Back home takes a tap", async ({ page }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "running");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
    const home = page.getByRole("link", BACK_HOME);
    const box = await home.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(40);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
    await home.tap();
    await expect(page).toHaveURL(HOME_URL);
    await expectSiteVisible(page);
  });
});

test.describe("404 page with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("rests on one calm frame", async ({ page }) => {
    await page.goto(MISSING);
    await expect(canvas(page)).toHaveAttribute("data-state", "still");
    const first = await pixels(page);
    await page.waitForTimeout(800);
    expect(await pixels(page)).toBe(first);
    await expect(page.getByRole("link", BACK_HOME)).toBeVisible();
  });
});
