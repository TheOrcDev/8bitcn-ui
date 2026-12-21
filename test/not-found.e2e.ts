import { expect, type Page, test } from "@playwright/test";

// The Cloud Post 404 screensaver, in the built site: server fallback, wake
// input, keyboard and touch, reduced motion, tab visibility, search, and the
// registry's JSON 404s, which must stay untouched.

const MISSING = "/this-page-does-not-exist";
const HEADING = /page not found/i;
const HOME_LINK = /<a[^>]*href="\/"/;
const DOCS_LINK = /<a[^>]*href="\/docs"/;
const NOINDEX = /<meta name="robots" content="noindex/;
const HOME_URL = /\/$/;
const section = (page: Page) => page.locator("section[data-state]");
const waysOut = (page: Page) =>
  page.getByRole("navigation", { name: "Ways out" });
const balloon = (page: Page) => page.locator(".cp-balloon");

async function waitAsleep(page: Page) {
  await page.goto(MISSING);
  await expect(section(page)).toHaveAttribute("data-state", "sleeping", {
    timeout: 15_000,
  });
}

const playState = (page: Page) =>
  balloon(page).evaluate((el) => getComputedStyle(el).animationPlayState);

test.describe("404 page", () => {
  test("server HTML: 404 status, heading, real links, noindex", async ({
    request,
  }) => {
    const response = await request.get(MISSING);
    expect(response.status()).toBe(404);
    const html = await response.text();
    expect(html).toContain("404 · Page not found");
    expect(html).toMatch(HOME_LINK);
    expect(html).toMatch(DOCS_LINK);
    expect(html).toMatch(NOINDEX);
    expect(html).toContain("<title>404 | 8bitcn/ui</title>");
    // The art is a lazy chunk, never in the server HTML.
    expect(html).not.toContain("cp-drift");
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

  test("sleeps, plays, and wakes for good on a key", async ({ page }) => {
    await waitAsleep(page);
    await expect(
      page.getByRole("button", { name: "Show links" })
    ).toBeVisible();
    expect(await playState(page)).toBe("running");

    await page.keyboard.press("Shift");
    await expect(section(page)).toHaveAttribute("data-state", "awake");
    expect(await playState(page)).toBe("paused");
    await expect(page.getByText("That address floated away.")).toBeVisible();

    // Stays awake.
    await page.waitForTimeout(500);
    await expect(section(page)).toHaveAttribute("data-state", "awake");
  });

  test("Tab is never swallowed and reaches the actions", async ({ page }) => {
    await waitAsleep(page);
    await page.keyboard.press("Tab");
    await expect(section(page)).toHaveAttribute("data-state", "awake");
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe(
      "BODY"
    );

    // From the heading, Tab walks the three ways out in order.
    await page.getByRole("heading", { name: HEADING }).evaluate((heading) => {
      heading.setAttribute("tabindex", "-1");
      (heading as HTMLElement).focus();
    });
    await page.keyboard.press("Tab");
    await expect(
      waysOut(page).getByRole("link", { name: "Home" })
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      waysOut(page).getByRole("link", { name: "Docs" })
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(
      waysOut(page).getByRole("button", { name: "Search" })
    ).toBeFocused();
  });

  test("search opens the site dialog and focus comes back", async ({
    page,
  }) => {
    await waitAsleep(page);
    await page.keyboard.press("Shift");
    const search = waysOut(page).getByRole("button", { name: "Search" });
    await search.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(search).toBeFocused();
  });

  test("pauses while the tab is hidden and resumes after", async ({ page }) => {
    await waitAsleep(page);
    const setVisibility = (state: "hidden" | "visible") =>
      page.evaluate((next) => {
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => next,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);

    await setVisibility("hidden");
    await expect.poll(() => playState(page)).toBe("paused");
    await expect(section(page)).toHaveAttribute("data-state", "sleeping");
    await setVisibility("visible");
    await expect.poll(() => playState(page)).toBe("running");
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
    await page.waitForTimeout(2500);
    const scripts = await Promise.all(bodies);
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.some((js) => js.includes("cp-drift"))).toBe(false);
  });
});

test.describe("404 page on touch", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 360, height: 780 },
  });

  test("the first tap only wakes; the next one follows the link", async ({
    page,
  }) => {
    await waitAsleep(page);
    const home = waysOut(page).getByRole("link", { name: "Home" });
    const box = await home.boundingBox();
    if (!box) {
      throw new Error("Home link has no box");
    }
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.touchscreen.tap(x, y);
    await expect(section(page)).toHaveAttribute("data-state", "awake");
    await page.waitForTimeout(300);
    expect(new URL(page.url()).pathname).toBe(MISSING);

    await page.waitForTimeout(400);
    await page.touchscreen.tap(x, y);
    await expect(page).toHaveURL(HOME_URL);
  });

  test("fits 360 px without sideways scroll", async ({ page }) => {
    await waitAsleep(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("404 page with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the parked frame with the actions visible", async ({ page }) => {
    await page.goto(MISSING);
    await expect(page.locator("[data-scene-state=ready]")).toBeAttached({
      timeout: 15_000,
    });
    await expect(section(page)).toHaveAttribute("data-state", "awake");
    await expect(page.locator("[data-slot=wake-panel]")).toHaveCSS(
      "opacity",
      "1"
    );
    await expect(balloon(page)).toHaveCSS("animation-name", "none");
  });
});

test.describe("404 page without JavaScript", () => {
  test("links work, search stays out of the way, nothing shifts later", async ({
    browser,
    page,
  }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const noJs = await context.newPage();
    await noJs.goto(MISSING);
    const home = waysOut(noJs).getByRole("link", { name: "Home" });
    await expect(home).toBeVisible();
    await expect(waysOut(noJs).getByRole("button")).toHaveCount(0);
    const before = await home.boundingBox();
    await context.close();

    await page.goto(MISSING);
    await page.keyboard.press("Shift");
    await expect(
      waysOut(page).getByRole("button", { name: "Search" })
    ).toBeVisible();
    const after = await waysOut(page)
      .getByRole("link", { name: "Home" })
      .boundingBox();

    expect(Math.abs((after?.x ?? 0) - (before?.x ?? 0))).toBeLessThanOrEqual(1);
    expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(1);
  });
});
