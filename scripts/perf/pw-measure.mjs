// Playwright + CDP field-style measurement with throttling.
// node pw-measure.mjs <label> <baseUrl> <runs> <profile:mobile|desktop> <path...>
// Records: FCP, LCP, CLS, long tasks (TBT after FCP), React inject/first-commit (hydration),
// bytes by type before and after scrolling, request counts, INP for scripted interactions.
// Writes $PERF_OUT/pw/<label>/<profile>/<slug>-<n>.json (default <repo>/.perf). CHROME_PATH picks the browser.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const here = dirname(fileURLToPath(import.meta.url));
const [label, base, runsArg, profile, ...paths] = process.argv.slice(2);
const runs = Number(runsArg || 3);
const outDir = join(
  process.env.PERF_OUT ?? join(here, "..", "..", ".perf"),
  "pw",
  label,
  profile
);
mkdirSync(outDir, { recursive: true });
const LEADING_SLASH = /^\//;
const SLASHES = /\//g;
const slug = (p) =>
  p === "/" ? "home" : p.replace(LEADING_SLASH, "").replace(SLASHES, "_");

const PROFILES = {
  // Lighthouse "mobileSlow4G" devtools-applied values + 4x CPU
  mobile: {
    viewport: { width: 412, height: 823 },
    deviceScaleFactor: 1.75,
    isMobile: true,
    hasTouch: true,
    userAgent:
      "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36",
    net: {
      latency: 562.5,
      download: (1474.56 * 1024) / 8,
      upload: (675 * 1024) / 8,
    },
    cpu: 4,
  },
  desktop: {
    viewport: { width: 1350, height: 940 },
    deviceScaleFactor: 1,
    isMobile: false,
    hasTouch: false,
    userAgent:
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
    net: {
      latency: 40,
      download: (10_240 * 1024) / 8,
      upload: (10_240 * 1024) / 8,
    },
    cpu: 1,
  },
};
const prof = PROFILES[profile];

const INIT = () => {
  const P = {
    inject: [],
    commits: [],
    // First commit whose root is no longer dehydrated: the shell has
    // hydrated. The first commit alone can come earlier (a deferred-value
    // pass), which made a docs page look like it hydrated sooner.
    rootHydrated: null,
    longtasks: [],
    events: [],
    lcp: 0,
    lcpEl: null,
    cls: 0,
    fcp: 0,
  };
  window.__perf = P;
  const noop = () => undefined;
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true,
    renderers: new Map(),
    isDisabled: false,
    inject(r) {
      P.inject.push(performance.now());
      const id = this.renderers.size + 1;
      this.renderers.set(id, r);
      return id;
    },
    onCommitFiberRoot(_id, root) {
      const now = performance.now();
      P.commits.push(now);
      if (
        P.rootHydrated === null &&
        root?.current?.memoizedState?.isDehydrated === false
      ) {
        P.rootHydrated = now;
      }
    },
    onCommitFiberUnmount: noop,
    onPostCommitFiberRoot: noop,
    onScheduleFiberRoot: noop,
    checkDCE: noop,
  };
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        P.longtasks.push([e.startTime, e.duration]);
      }
    }).observe({ type: "longtask", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        P.lcp = e.startTime;
        P.lcpEl = e.element
          ? `${e.element.tagName} ${(e.element.getAttribute("alt") || e.element.textContent || "").slice(0, 40)}`
          : e.url;
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (!e.hadRecentInput) {
          P.cls += e.value;
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.name === "first-contentful-paint") {
          P.fcp = e.startTime;
        }
      }
    }).observe({ type: "paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) {
        if (e.interactionId) {
          P.events.push({
            id: e.interactionId,
            name: e.name,
            start: e.startTime,
            dur: e.duration,
            input: e.processingStart - e.startTime,
            proc: e.processingEnd - e.processingStart,
          });
        }
      }
    }).observe({ type: "event", durationThreshold: 16, buffered: true });
  } catch {
    // An observer type this browser lacks: keep the ones that registered.
  }
};

function typeOf(t) {
  return (
    {
      Script: "js",
      Stylesheet: "css",
      Font: "font",
      Image: "img",
      Document: "doc",
      Fetch: "fetch",
      XHR: "fetch",
    }[t] || "other"
  );
}

async function measure(browser, path, run) {
  const ctx = await browser.newContext({
    viewport: prof.viewport,
    deviceScaleFactor: prof.deviceScaleFactor,
    isMobile: prof.isMobile,
    hasTouch: prof.hasTouch,
    userAgent: prof.userAgent,
    colorScheme: "light",
  });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: prof.net.latency,
    downloadThroughput: prof.net.download,
    uploadThroughput: prof.net.upload,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: prof.cpu });
  const reqs = new Map();
  let phase = "load";
  cdp.on("Network.requestWillBeSent", (e) => {
    reqs.set(e.requestId, {
      url: e.request.url,
      type: "other",
      bytes: 0,
      phase,
    });
  });
  cdp.on("Network.responseReceived", (e) => {
    const r = reqs.get(e.requestId);
    if (r) {
      r.type = typeOf(e.type);
    }
  });
  cdp.on("Network.loadingFinished", (e) => {
    const r = reqs.get(e.requestId);
    if (r) {
      r.bytes = e.encodedDataLength;
    }
  });
  await page.addInitScript(INIT);
  const t0 = Date.now();
  await page.goto(base + path, { waitUntil: "load", timeout: 120_000 });
  const loadWall = Date.now() - t0;
  // settle: wait until no long task / network for 2s, max 25s
  await page.waitForTimeout(4000);
  try {
    await page.waitForLoadState("networkidle", { timeout: 20_000 });
  } catch {
    // Never reached network idle: measure what loaded.
  }
  await page.waitForTimeout(1500);
  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0];
    return {
      ttfb: n.responseStart,
      dcl: n.domContentLoadedEventEnd,
      load: n.loadEventEnd,
      domNodes: document.getElementsByTagName("*").length,
    };
  });
  const p0 = await page.evaluate(() =>
    JSON.parse(JSON.stringify(window.__perf))
  );
  const sumBy = (filter) => {
    const out = {
      requests: 0,
      kB: 0,
      js: 0,
      css: 0,
      font: 0,
      img: 0,
      doc: 0,
      fetch: 0,
      other: 0,
      jsReq: 0,
    };
    for (const r of reqs.values()) {
      if (!filter(r)) {
        continue;
      }
      out.requests++;
      out[r.type] += r.bytes / 1024;
      out.kB += r.bytes / 1024;
      if (r.type === "js") {
        out.jsReq++;
      }
    }
    for (const k of Object.keys(out)) {
      out[k] = +out[k].toFixed(1);
    }
    return out;
  };
  const initial = sumBy((r) => r.phase === "load");

  // Interaction 1: theme toggle (whole-tree re-render). Use the header mode switcher.
  const interactions = [];
  async function interact(name, locator) {
    try {
      const el = page.locator(locator).first();
      if (!(await el.count())) {
        return;
      }
      await el.scrollIntoViewIfNeeded({ timeout: 3000 });
      const before = await page.evaluate(() => window.__perf.events.length);
      await el.click({ timeout: 5000 });
      await page.waitForTimeout(1500);
      const evs = await page.evaluate(
        (b) => window.__perf.events.slice(b),
        before
      );
      const max = evs.reduce((m, e) => Math.max(m, e.dur), 0);
      interactions.push({ name, maxEventMs: max, events: evs.length });
    } catch (e) {
      interactions.push({ name, error: String(e.message).slice(0, 80) });
    }
  }
  phase = "interact";
  await interact(
    "theme-toggle",
    'header button[aria-label*="mode" i], header button[aria-label*="theme" i], header button:has(svg):right-of(a)'
  );
  await interact(
    "theme-toggle-back",
    'header button[aria-label*="mode" i], header button[aria-label*="theme" i]'
  );
  if (path.startsWith("/docs/")) {
    await interact("test-player-open", 'button:has-text("Test")');
  }
  // Scroll the whole page to trigger lazy islands, then measure total weight.
  phase = "scroll";
  await page.evaluate(async () => {
    const step = window.innerHeight * 0.8;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 250));
    }
  });
  await page.waitForTimeout(3000);
  try {
    await page.waitForLoadState("networkidle", { timeout: 15_000 });
  } catch {
    // Never reached network idle: measure what loaded.
  }
  const after = sumBy(() => true);
  const p1 = await page.evaluate(() => ({
    commits: window.__perf.commits.length,
    domNodes: document.getElementsByTagName("*").length,
    longtasks: window.__perf.longtasks.length,
  }));
  const fcp = p0.fcp;
  const tbt = p0.longtasks
    .filter(([s]) => s >= fcp)
    .reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
  const longTaskTotal = p0.longtasks.reduce((a, [, d]) => a + d, 0);
  const inject = p0.inject[0] ?? null;
  const firstCommit = p0.commits[0] ?? null;
  const hydrated = p0.rootHydrated ?? firstCommit;
  const res = {
    path,
    profile,
    run,
    loadWall,
    ttfb: Math.round(nav.ttfb),
    fcp: Math.round(fcp),
    lcp: Math.round(p0.lcp),
    lcpEl: p0.lcpEl,
    cls: +p0.cls.toFixed(3),
    dcl: Math.round(nav.dcl),
    load: Math.round(nav.load),
    tbtAfterFcp: Math.round(tbt),
    longTaskTotal: Math.round(longTaskTotal),
    longTasks: p0.longtasks.length,
    reactInjectAt: inject && Math.round(inject),
    firstCommitAt: firstCommit && Math.round(firstCommit),
    hydratedAt: hydrated && Math.round(hydrated),
    hydrationWindow: inject && hydrated ? Math.round(hydrated - inject) : null,
    commitsDuringLoad: p0.commits.length,
    domNodesInitial: nav.domNodes,
    domNodesAfterScroll: p1.domNodes,
    initial,
    afterScroll: after,
    interactions,
    topJs: [...reqs.values()]
      .filter((r) => r.type === "js")
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 12)
      .map((r) => ({
        url: r.url.replace(base, "").slice(0, 90),
        kB: +(r.bytes / 1024).toFixed(1),
        phase: r.phase,
      })),
  };
  await ctx.close();
  return res;
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-gpu"],
});
try {
  for (const p of paths) {
    for (let n = 1; n <= runs; n++) {
      try {
        const r = await measure(browser, p, n);
        writeFileSync(
          join(outDir, `${slug(p)}-${n}.json`),
          JSON.stringify(r, null, 1)
        );
        console.log(
          `${label} ${profile} ${p} #${n}: fcp=${r.fcp} lcp=${r.lcp} hydrated=${r.hydratedAt} hydWin=${r.hydrationWindow} tbt=${r.tbtAfterFcp} js=${r.initial.js}KB/${r.initial.jsReq} total=${r.initial.kB}KB req=${r.initial.requests} afterScroll=${r.afterScroll.kB}KB(js ${r.afterScroll.js}) inp=${JSON.stringify(r.interactions.map((i) => [i.name, i.maxEventMs ?? i.error]))}`
        );
      } catch (e) {
        console.log(`${label} ${profile} ${p} #${n}: ERROR ${e.message}`);
      }
    }
  }
} finally {
  await browser.close();
}
