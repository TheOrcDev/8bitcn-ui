import { expect, type Page, test } from "@playwright/test";

// Axe Trail on /play, in the built site: the route renders without the game,
// loads the game chunk only there, starts, moves, pauses, honours reduced
// motion, and plays on a 360 px touch screen.

const PLAY = "/play";
// A string only the game chunk contains (the renderer's canvas check).
const GAME_MARKER = "Axe Trail needs a 2D canvas";
const BOG_LEVEL = /2-1/;
const BOSS_LEVEL = /4-1/;
const DOCS_URL = /\/docs/;
const PAUSE_BUTTON = /^Pause/;

const game = (page: Page) => page.locator("[data-game=axe-trail]");
const canvas = (page: Page) => page.locator("canvas[data-scene=axe-trail]");
const playerX = async (page: Page) =>
  Number(await canvas(page).getAttribute("data-player-x"));

/** Every script the page loaded that contains `marker`. */
function watchScripts(page: Page, marker: string) {
  const hits: string[] = [];
  page.on("response", async (response) => {
    const type = response.headers()["content-type"] ?? "";
    if (!type.includes("javascript")) {
      return;
    }
    const body = await response.text().catch(() => "");
    if (body.includes(marker)) {
      hits.push(response.url());
    }
  });
  return hits;
}

async function startFirstLevel(page: Page) {
  await page.goto(PLAY);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "New game" }).click();
  await expect(game(page)).toHaveAttribute("data-screen", "intro");
  await page.getByRole("button", { name: "Start 1-1" }).click();
  await expect(game(page)).toHaveAttribute("data-screen", "playing");
}

test.describe("Axe Trail", () => {
  test("server HTML has the title, story and controls, not the game", async ({
    request,
  }) => {
    const response = await request.get(PLAY);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain("Axe Trail");
    expect(html).toContain("Ember Totem");
    expect(html).toContain("How to play");
    expect(html).not.toContain(GAME_MARKER);
  });

  for (const path of ["/", "/docs"]) {
    test(`${path} never loads the game code`, async ({ page }) => {
      const hits = watchScripts(page, GAME_MARKER);
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(hits).toEqual([]);
    });
  }

  test("starts, runs right, jumps, and pauses with Escape", async ({
    page,
  }) => {
    const hits = watchScripts(page, GAME_MARKER);
    await startFirstLevel(page);
    expect(hits.length).toBeGreaterThan(0);

    const before = await playerX(page);
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(() => playerX(page), { timeout: 5000 })
      .toBeGreaterThan(before + 40);
    await page.keyboard.press("Space");
    await page.keyboard.up("ArrowRight");

    await page.keyboard.press("Escape");
    await expect(game(page)).toHaveAttribute("data-screen", "paused");
    await expect(page.getByRole("button", { name: "RESUME" })).toBeFocused();
    const paused = await playerX(page);
    await page.waitForTimeout(300);
    expect(await playerX(page)).toBe(paused);

    await page.keyboard.press("Escape");
    await expect(game(page)).toHaveAttribute("data-screen", "playing");
  });

  test("pauses when the window loses focus", async ({ page }) => {
    await startFirstLevel(page);
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    await expect(game(page)).toHaveAttribute("data-screen", "paused");
  });

  test("game keys don't scroll a page that has room to scroll", async ({
    page,
  }) => {
    await page.setViewportSize({ height: 650, width: 1280 });
    await startFirstLevel(page);
    const room = await page.evaluate(
      () =>
        document.documentElement.scrollHeight -
        window.innerHeight -
        window.scrollY
    );
    expect(room).toBeGreaterThan(40);
    const scroll = await page.evaluate(() => window.scrollY);
    for (const key of ["ArrowDown", "Space", "ArrowUp"]) {
      await page.keyboard.press(key);
    }
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  });

  test("keys keep working after a click outside the game", async ({ page }) => {
    await startFirstLevel(page);
    await page.getByRole("heading", { name: "How to play" }).click();
    const before = await playerX(page);
    await page.keyboard.down("ArrowRight");
    await expect
      .poll(() => playerX(page), { timeout: 5000 })
      .toBeGreaterThan(before + 40);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.press("Escape");
    await expect(game(page)).toHaveAttribute("data-screen", "paused");
  });

  test("Ctrl+K opens the site search without a chop-dash", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "axe-trail:v1",
        JSON.stringify({ best: {}, unlocked: 2 })
      );
    });
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Levels" }).click();
    await page.getByRole("button", { name: BOG_LEVEL }).click();
    await page.getByRole("button", { name: "Start 2-1" }).click();
    await expect(game(page)).toHaveAttribute("data-screen", "playing");
    // K alone dashes from the bog on; with Ctrl or Cmd it is the search.
    const before = await playerX(page);
    await page.keyboard.press("ControlOrMeta+KeyK");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.waitForTimeout(300);
    expect(await playerX(page)).toBe(before);
    // Escape closes the search and leaves the game running.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(game(page)).toHaveAttribute("data-screen", "playing");
  });

  test("Space on the focused Pause button pauses, not jumps", async ({
    page,
  }) => {
    await startFirstLevel(page);
    const y = Number(await canvas(page).getAttribute("data-player-y"));
    await page.getByRole("button", { name: PAUSE_BUTTON }).focus();
    await page.keyboard.press("Space");
    await expect(game(page)).toHaveAttribute("data-screen", "paused");
    expect(Number(await canvas(page).getAttribute("data-player-y"))).toBe(y);
  });

  test("opens Options from the pause menu and goes back to it", async ({
    page,
  }) => {
    await startFirstLevel(page);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Options" }).click();
    await expect(page.getByRole("switch", { name: "Sound" })).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(game(page)).toHaveAttribute("data-screen", "paused");
    await page.getByRole("button", { name: "RESUME" }).click();
    await expect(game(page)).toHaveAttribute("data-screen", "playing");
  });

  test("closes its audio when the player leaves /play", async ({ page }) => {
    await page.addInitScript(() => {
      const contexts: AudioContext[] = [];
      const Real = window.AudioContext;
      window.AudioContext = class extends Real {
        constructor(options?: AudioContextOptions) {
          super(options);
          contexts.push(this);
        }
      };
      Object.assign(window, { axeTrailContexts: contexts });
    });
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Options" }).click();
    await page.getByRole("switch", { name: "Sound" }).click();
    const states = () =>
      page.evaluate(() =>
        (
          (window as unknown as { axeTrailContexts: AudioContext[] })
            .axeTrailContexts ?? []
        ).map((c) => c.state)
      );
    await expect.poll(states).toEqual(["running"]);
    await page.getByRole("link", { name: "Docs", exact: true }).first().click();
    await page.waitForURL(DOCS_URL);
    await expect.poll(states).toEqual(["closed"]);
  });

  test("reduced motion turns on the Reduce motion option", async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Options" }).click();
    await expect(
      page.getByRole("switch", { name: "Reduce motion" })
    ).toBeChecked();
    await context.close();
  });

  test("Sound starts off and plays effects without errors once on", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Options" }).click();
    const sound = page.getByRole("switch", { name: "Sound" });
    await expect(sound).not.toBeChecked();
    await sound.click();
    await expect(sound).toBeChecked();
    await page.getByRole("button", { name: "Back" }).click();
    await page.getByRole("button", { name: "New game" }).click();
    await page.getByRole("button", { name: "Start 1-1" }).click();
    await page.keyboard.press("Space");
    await page.keyboard.press("KeyX");
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test("shows the DASH pad from the bog on", async ({ browser }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { height: 740, width: 360 },
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      localStorage.setItem(
        "axe-trail:v1",
        JSON.stringify({ best: {}, unlocked: 2 })
      );
    });
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Levels" }).click();
    await page.getByRole("button", { name: BOG_LEVEL }).click();
    await page.getByRole("button", { name: "Start 2-1" }).click();
    await expect(page.getByRole("button", { name: "Chop-dash" })).toBeVisible();
    // All five pads sit inside the game frame, and nothing scrolls sideways.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBeLessThanOrEqual(360);
    const frame = await page.getByRole("application").boundingBox();
    const pads = page.locator("[data-touch-pads] button");
    await expect(pads).toHaveCount(5);
    for (const box of await pads.evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().toJSON())
    )) {
      expect(box.left).toBeGreaterThanOrEqual((frame?.x ?? 0) - 0.5);
      expect(box.right).toBeLessThanOrEqual(
        (frame?.x ?? 0) + (frame?.width ?? 0) + 0.5
      );
      expect(box.width).toBeGreaterThanOrEqual(44);
    }
    await context.close();
  });

  test("lists every level, up to the Rust Warden", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "axe-trail:v1",
        JSON.stringify({ best: {}, unlocked: 6 })
      );
    });
    await page.goto(PLAY);
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.getByRole("button", { name: "Levels" }).click();
    for (const id of ["1-1", "1-2", "2-1", "2-2", "3-1", "3-2", "4-1"]) {
      await expect(
        page.getByRole("button", { name: new RegExp(id) })
      ).toBeEnabled();
    }
    await page.getByRole("button", { name: BOSS_LEVEL }).click();
    await page.getByRole("button", { name: "Start 4-1" }).click();
    await expect(game(page)).toHaveAttribute("data-level", "4-1");
    await expect(game(page)).toHaveAttribute("data-screen", "playing");
  });

  test("plays on a 360 px touch screen with on-screen pads", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      viewport: { height: 740, width: 360 },
    });
    const page = await context.newPage();
    await startFirstLevel(page);
    const width = await page.evaluate(() => document.body.scrollWidth);
    expect(width).toBeLessThanOrEqual(360);

    const right = page.getByRole("button", { name: "Move right" });
    await expect(right).toBeVisible();
    const before = await playerX(page);
    const box = await right.boundingBox();
    if (!box) {
      throw new Error("Move right pad has no box");
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await expect
      .poll(() => playerX(page), { timeout: 5000 })
      .toBeGreaterThan(before + 30);
    await page.mouse.up();
    await context.close();
  });
});
