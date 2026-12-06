// Lighthouse runner: node lh-run.mjs <label> <baseUrl> <runs> <formFactor:mobile|desktop> <path...>
// Writes one compact JSON summary per run to $PERF_OUT/lh/<label>/<form>/<slug>-<n>.json (default <repo>/.perf).
// CHROME_PATH picks the browser (default /usr/bin/chromium).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";

const here = dirname(fileURLToPath(import.meta.url));
const [label, base, runsArg, form, ...paths] = process.argv.slice(2);
const runs = Number(runsArg || 3);
const outDir = join(
  process.env.PERF_OUT ?? join(here, "..", "..", ".perf"),
  "lh",
  label,
  form
);
mkdirSync(outDir, { recursive: true });

const LEADING_SLASH = /^\//;
const SLASHES = /\//g;
const slug = (p) =>
  p === "/" ? "home" : p.replace(LEADING_SLASH, "").replace(SLASHES, "_");

function summarize(lhr) {
  const a = lhr.audits;
  const num = (id) => a[id]?.numericValue ?? null;
  const byType = {};
  for (const item of a["resource-summary"]?.details?.items ?? []) {
    byType[item.resourceType] = {
      requests: item.requestCount,
      transferKB: +(item.transferSize / 1024).toFixed(1),
    };
  }
  const reqs = a["network-requests"]?.details?.items ?? [];
  const jsReqs = reqs
    .filter((r) => r.resourceType === "Script")
    .map((r) => ({
      url: r.url.replace(base, ""),
      kB: +(r.transferSize / 1024).toFixed(1),
      resKB: +((r.resourceSize ?? 0) / 1024).toFixed(1),
    }))
    .sort((x, y) => y.kB - x.kB);
  const fonts = reqs
    .filter((r) => r.resourceType === "Font")
    .map((r) => ({
      url: r.url.replace(base, ""),
      kB: +(r.transferSize / 1024).toFixed(1),
    }));
  const images = reqs
    .filter((r) => r.resourceType === "Image")
    .map((r) => ({
      url: r.url.replace(base, "").slice(0, 160),
      kB: +(r.transferSize / 1024).toFixed(1),
      mime: r.mimeType,
    }))
    .sort((x, y) => y.kB - x.kB);
  const css = reqs
    .filter((r) => r.resourceType === "Stylesheet")
    .map((r) => ({
      url: r.url.replace(base, "").slice(0, 120),
      kB: +(r.transferSize / 1024).toFixed(1),
      resKB: +((r.resourceSize ?? 0) / 1024).toFixed(1),
    }));
  const mainThread = {};
  for (const it of a["mainthread-work-breakdown"]?.details?.items ?? []) {
    mainThread[it.group] = Math.round(it.duration);
  }
  const bootup = (a["bootup-time"]?.details?.items ?? [])
    .slice(0, 8)
    .map((it) => ({
      url: String(it.url).replace(base, ""),
      total: Math.round(it.total),
      scripting: Math.round(it.scripting),
      parse: Math.round(it.scriptParseCompile),
    }));
  const unusedJs = a["unused-javascript"]?.details?.overallSavingsBytes ?? null;
  const unusedCss = a["unused-css-rules"]?.details?.overallSavingsBytes ?? null;
  return {
    url: lhr.finalDisplayedUrl,
    fetchTime: lhr.fetchTime,
    lighthouse: lhr.lighthouseVersion,
    score: Math.round((lhr.categories.performance?.score ?? 0) * 100),
    metrics: {
      FCP: num("first-contentful-paint"),
      LCP: num("largest-contentful-paint"),
      TBT: num("total-blocking-time"),
      CLS: num("cumulative-layout-shift"),
      SI: num("speed-index"),
      TTI: num("interactive"),
      TTFB: num("server-response-time"),
      maxFID: num("max-potential-fid"),
    },
    totalKB: +((num("total-byte-weight") ?? 0) / 1024).toFixed(1),
    requests: reqs.length,
    byType,
    domSize: num("dom-size"),
    mainThreadMs: num("mainthread-work-breakdown"),
    bootupMs: num("bootup-time"),
    mainThread,
    bootup,
    unusedJsKB: unusedJs == null ? null : +(unusedJs / 1024).toFixed(1),
    unusedCssKB: unusedCss == null ? null : +(unusedCss / 1024).toFixed(1),
    lcpElement:
      a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]
        ?.node?.snippet ?? null,
    renderBlocking: (a["render-blocking-resources"]?.details?.items ?? []).map(
      (r) => ({ url: r.url.replace(base, ""), ms: r.wastedMs })
    ),
    jsReqs,
    fonts,
    images,
    css,
    thirdParty: (a["third-party-summary"]?.details?.items ?? []).map((t) => ({
      entity: typeof t.entity === "string" ? t.entity : t.entity?.text,
      kB: +(t.transferSize / 1024).toFixed(1),
      blockingMs: Math.round(t.blockingTime),
    })),
  };
}

for (const p of paths) {
  for (let n = 1; n <= runs; n++) {
    const chrome = await launch({
      chromePath: process.env.CHROME_PATH ?? "/usr/bin/chromium",
      chromeFlags: [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--no-first-run",
        "--disable-extensions",
      ],
    });
    try {
      const flags = {
        port: chrome.port,
        output: "json",
        logLevel: "error",
        onlyCategories: ["performance"],
      };
      const config = form === "desktop" ? desktopConfig : undefined;
      const res = await lighthouse(base + p, flags, config);
      const s = summarize(res.lhr);
      s.path = p;
      s.form = form;
      s.run = n;
      if (res.lhr.runtimeError) {
        s.runtimeError = res.lhr.runtimeError;
      }
      writeFileSync(
        join(outDir, `${slug(p)}-${n}.json`),
        JSON.stringify(s, null, 1)
      );
      console.log(
        `${label} ${form} ${p} #${n}: score=${s.score} FCP=${Math.round(s.metrics.FCP)} LCP=${Math.round(s.metrics.LCP)} TBT=${Math.round(s.metrics.TBT)} CLS=${s.metrics.CLS?.toFixed(3)} JS=${s.byType.script?.transferKB}KB total=${s.totalKB}KB req=${s.requests}`
      );
    } catch (e) {
      console.log(`${label} ${form} ${p} #${n}: ERROR ${e.message}`);
    } finally {
      await chrome.kill();
    }
  }
}
