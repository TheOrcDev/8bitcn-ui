// Plays every docs preview's behaviors twice in a row, without a reload, and
// fails when a run fails. The Test button remounts the preview before each
// run, so the second run must pass too: state a demo leaves outside its
// preview (a paused toast region, a page-wide setting) shows up here.
//
//   pnpm build && pnpm behaviors:repeat           starts `pnpm start` itself
//   BEHAVIORS_BASE_URL=http://localhost:3000 pnpm behaviors:repeat
//   BEHAVIORS_ITEMS=toast,dialog pnpm behaviors:repeat
//
// PORT (default 3000) picks the port for the server it starts. RUNS (default
// 2) and CONCURRENCY (default 4) tune the sweep.

import { spawn } from "node:child_process";

import { chromium } from "@playwright/test";

import { collectBehaviorCases } from "./lib/helpers.mjs";

const port = Number(process.env.PORT ?? 3000);
const external = process.env.BEHAVIORS_BASE_URL;
const baseURL = external ?? `http://localhost:${port}`;
const runs = Number(process.env.RUNS ?? 2);
const concurrency = Number(process.env.CONCURRENCY ?? 4);
const only = process.env.BEHAVIORS_ITEMS?.split(",")
  .map((name) => name.trim())
  .filter(Boolean);

/* ------------------------------------------------------------ the server */

async function answers(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await answers(url)) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No server answered at ${url}`);
}

function startServer() {
  const server = spawn("pnpm", ["start", "--port", String(port)], {
    stdio: ["ignore", "ignore", "inherit"],
    detached: process.platform !== "win32",
  });
  const stop = () => {
    try {
      process.kill(-server.pid);
    } catch {
      server.kill();
    }
  };
  return { server, stop };
}

/* ------------------------------------------------------------- the sweep */

async function playCase(browser, { name, previews, url }) {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const failures = [];
  try {
    await page.goto(baseURL + url, { waitUntil: "load", timeout: 120_000 });
    // As in the e2e suite: every preview of this name, each with its count.
    await page.waitForFunction(
      ([preview, expected]) => {
        const found = Array.from(
          document.querySelectorAll("[data-behavior-preview]")
        ).filter((element) => element.dataset.behaviorPreview === preview);
        return (
          found.length >= expected &&
          found.every((element) => element.dataset.behaviorCount !== undefined)
        );
      },
      [name, previews],
      { timeout: 60_000 }
    );
    const titles = await page.$$eval(
      `[data-behavior-preview="${name}"]`,
      (cards) =>
        cards
          .filter((card) => card.dataset.behaviorCount !== "0")
          .map((card) => card.querySelector("h2")?.textContent ?? "")
    );
    for (const title of titles) {
      for (let run = 1; run <= runs; run++) {
        const result = await page.evaluate(
          ([preview, previewTitle]) =>
            window.__8bitcn?.behaviors?.run(preview, {
              includeCiOnly: true,
              instant: true,
              title: previewTitle,
            }),
          [name, title]
        );
        const failed = (result?.results ?? [])
          .filter((row) => row.status === "failed")
          .map((row) => `${row.id}: ${row.message}`);
        if (!result) {
          failed.push(`run("${name}") returned nothing`);
        }
        if (failed.length > 0) {
          failures.push({ run, title, failed });
        }
      }
    }
  } catch (error) {
    failures.push({
      run: 0,
      title: "",
      failed: [error.message.split("\n")[0]],
    });
  } finally {
    await context.close();
  }
  return failures;
}

async function main() {
  const cases = await collectBehaviorCases({ only });
  if (!external && (await answers(`${baseURL}/docs`))) {
    // Otherwise `pnpm start` fails to bind and the sweep tests that server.
    throw new Error(
      `Port ${port} is taken. Stop that server, pick another PORT, or set BEHAVIORS_BASE_URL to use it.`
    );
  }
  const { stop } = external ? { stop: () => undefined } : startServer();
  const started = Date.now();
  let browser;
  try {
    await waitForServer(`${baseURL}/docs`, 120_000);
    browser = await chromium.launch();
    const queue = [...cases];
    const report = [];
    await Promise.all(
      Array.from({ length: concurrency }, async () => {
        while (queue.length > 0) {
          const next = queue.shift();
          const failures = await playCase(browser, next);
          for (const failure of failures) {
            report.push({ ...next, ...failure });
          }
        }
      })
    );
    const seconds = Math.round((Date.now() - started) / 1000);
    console.log(
      `behaviors repeat: ${cases.length} docs cases, ${runs} runs each, in ${seconds}s`
    );
    if (report.length === 0) {
      return 0;
    }
    for (const { failed, name, run, title, url } of report) {
      const which = run === 0 ? "load" : `run ${run}`;
      console.error(`\n✗ ${name} (${title || "page"}) on ${url}, ${which}:`);
      for (const line of failed) {
        console.error(`    ${line}`);
      }
    }
    const later = report.filter((entry) => entry.run > 1).length;
    console.error(
      `\n${report.length} failing run(s), ${later} of them on a repeat (state the run before left behind).`
    );
    return 1;
  } finally {
    await browser?.close();
    stop();
  }
}

main().then(
  (code) => process.exit(code),
  (error) => {
    console.error(error);
    process.exit(1);
  }
);
