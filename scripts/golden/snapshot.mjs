#!/usr/bin/env node
// Golden-output snapshot: everything a user receives from a production build,
// saved as files so two refs can be compared with scripts/golden/diff.mjs.
//
//   pnpm build && pnpm golden:snapshot             start `next start` on :3719
//   pnpm golden:snapshot --url http://127.0.0.1:3702   use a running server
//
// Options:
//   --out <dir>    snapshot folder (default: $GOLDEN_DIR/<short sha>[-dirty])
//   --name <name>  folder name under $GOLDEN_DIR instead of the sha
//   --dir <path>   the app to snapshot (default: this checkout); its .next,
//                  git sha, checks, agent CLI and theme list are used
//   --port <n>     port for the server it starts (default 3719)
//   --force        replace an existing snapshot folder
//
// Parts (core is always on; see scripts/golden/README.md):
//   --no-checks    skip behaviors:coverage --strict and size:components --json
//   --no-dom       skip the post-hydration DOM, mobile menu, sidebars, theme vars
//   --screens      add screenshots (several minutes)
//   --install      add the install smoke test (shadcn add 15 items + tsc)
//   --base <snap>  run the install smoke test when r/ differs from that
//                  snapshot's
//   --full         all of the above
//
// $GOLDEN_DIR defaults to ~/projects/8bitcn-ui-artifacts/halve-code/golden.
// A snapshot with errors is left at <out>.partial and never replaces <out>.
// Exit codes: 0 ok, 1 errors, 2 bad usage, 130/143 interrupted.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { hostname } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { captureBrowser, closeBrowsers, themeIds } from "./browser.mjs";
import { copyPageProps } from "./flight.mjs";
import { captureInstall, cleanupInstall } from "./install.mjs";
import { normalizeHtml, pagePath } from "./normalize.mjs";
import { run, startServer, stopAll } from "./process.mjs";
import {
  argValue,
  GUARD_VERSION,
  goldenDir,
  INSTALL_LOG,
  META_FILE,
  mapLimit,
  SERVER_LOG,
  snapshotPath,
} from "./shared.mjs";

const toolRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
const DEFAULT_PORT = 3719;
const CONCURRENCY = 8;
const FETCH_TIMEOUT_MS = 60_000;
const TOOL_TIMEOUT_MS = 180_000;
const CLI_REFERENCE_PAGE = "/docs/components/switch";

// Routes outside the sitemap. The 404 path is any missing page.
const EXTRA_PAGES = [
  "/dashboard",
  "/login",
  "/login-with-image",
  "/blocks/not-found-brick-breaker",
  "/blocks/not-found-crate-pusher",
];
const NOT_FOUND_PAGE = "/__golden-missing-page";
const REDIRECTS = ["/blocks"];
const OG_IMAGES = {
  default: "/og",
  switch:
    "/og?title=Switch&description=Displays%20an%208-bit%20switch%20component.",
};
const SEARCH_QUERIES = ["button", "health bar", "theme", "install"];
// Response headers that are part of what a client gets. Others (date, etag,
// x-nextjs-cache, link) change from run to run or repeat the body.
const KEPT_HEADERS = [
  "access-control-allow-origin",
  "cache-control",
  "content-disposition",
  "content-type",
  "location",
  "vary",
  "x-robots-tag",
];

const LOC = /<loc>([^<]+)<\/loc>/g;
const STYLESHEET_HREF =
  /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="(\/_next\/static\/[^"]+)"/g;
const CSS_RULE_END = /\}(?!\s*\n)/g;
const SOURCE_MAP = /\/\*# sourceMappingURL=[^*]*\*\//g;
const VARIANT_PREFIX = /^(?:legacy-|radix\/)/;
const SITEMAP_URL = /<url>[\s\S]*?<\/url>/g;
const TRAILING_SLASHES = /\/+$/;
const NON_WORD = /\W+/g;

// --- Arguments ---------------------------------------------------------------

const wants = (flag) => argv.includes(flag);
const appDir = resolve(argValue(argv, "--dir") ?? toolRoot);

function git(...args) {
  const result = spawnSync("git", args, { cwd: appDir, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : "";
}

const sha = git("rev-parse", "--short", "HEAD");
const dirty = git("status", "--porcelain", "--untracked-files=no") !== "";
const label = argValue(argv, "--name") ?? `${sha}${dirty ? "-dirty" : ""}`;
const outDir = resolve(argValue(argv, "--out") ?? join(goldenDir, label));
const workDir = `${outDir}.partial`;
const port = Number(argValue(argv, "--port") ?? DEFAULT_PORT);
const givenUrl = argValue(argv, "--url");
const base = (givenUrl ?? `http://127.0.0.1:${port}`).replace(
  TRAILING_SLASHES,
  ""
);
const full = wants("--full");
const installBase = argValue(argv, "--base");
const parts = {
  core: true,
  checks: !wants("--no-checks"),
  dom: !wants("--no-dom"),
  screens: full || wants("--screens"),
  install: full || wants("--install"),
};

if (!(Number.isInteger(port) && port > 0)) {
  console.error(`bad --port: ${argValue(argv, "--port")}`);
  process.exit(2);
}
if (existsSync(outDir) && !wants("--force")) {
  console.error(`${outDir} exists; pass --force to replace it.`);
  process.exit(2);
}

rmSync(workDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });

const counts = {};
const errors = [];
const responses = [];

// Set by a signal: from then on only the signal handler acts.
let interrupted = false;

function save(relPath, data) {
  if (interrupted) {
    return;
  }
  const file = join(workDir, relPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  const group = relPath.split("/")[0];
  counts[group] = (counts[group] ?? 0) + 1;
}

for (const [signal, code] of [
  ["SIGINT", 130],
  ["SIGTERM", 143],
]) {
  process.on(signal, async () => {
    interrupted = true;
    await Promise.allSettled([stopAll(), closeBrowsers()]);
    cleanupInstall();
    rmSync(workDir, { recursive: true, force: true });
    process.exit(code);
  });
}

// --- Fetching ----------------------------------------------------------------

/**
 * GET `path` without following redirects. Records the status and kept
 * headers for headers.txt. Returns the response with its body as a Buffer,
 * or null when the status isn't in `expect`. That's an error, except for a
 * 404 when `optional` (not recorded) and any outcome when `tolerant` (only
 * recorded, for routes that don't render reliably). `record: false`
 * keeps hashed URLs (CSS chunks) out of headers.txt.
 */
async function get(
  path,
  { expect = [200], optional = false, tolerant = false, record = true } = {}
) {
  let res;
  try {
    res = await fetch(`${base}${path}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    if (tolerant) {
      responses.push(`${path} fetch-failed`);
    } else {
      errors.push(`${path}: ${error.message}`);
    }
    return null;
  }
  if (optional && res.status === 404) {
    return null;
  }
  const kept = KEPT_HEADERS.filter((name) => res.headers.has(name)).map(
    (name) => `${name}=${res.headers.get(name).replaceAll(base, "")}`
  );
  if (record) {
    responses.push(`${path} ${res.status} ${kept.join("; ")}`);
  }
  if (!expect.includes(res.status)) {
    if (!tolerant) {
      errors.push(`${res.status} ${path}`);
    }
    return null;
  }
  return { status: res.status, body: Buffer.from(await res.arrayBuffer()) };
}

/** Fetch `path` and save it under the same relative path. */
async function mirror(path, options) {
  const res = await get(path, options);
  if (res) {
    save(path.slice(1), res.body);
  }
  return res?.body ?? null;
}

// --- Registry and behaviors ----------------------------------------------------

async function snapshotRegistry() {
  const index = await mirror("/r/registry.json");
  if (!index) {
    return;
  }
  const names = JSON.parse(index.toString()).items.map((item) => item.name);
  await mapLimit(names, CONCURRENCY, (name) => mirror(`/r/${name}.json`));

  // The index lists UI SDK items and `radix/<name>`. The `legacy-<name>`
  // aliases aren't listed: probe one per base name.
  const listed = new Set(names);
  const probes = [
    ...new Set(names.map((name) => name.replace(VARIANT_PREFIX, ""))),
  ]
    .flatMap((name) => [`radix/${name}`, `legacy-${name}`])
    .filter((name) => !listed.has(name));
  await mapLimit(probes, CONCURRENCY, (name) =>
    mirror(`/r/${name}.json`, { optional: true })
  );
}

async function snapshotBehaviors() {
  const index = await mirror("/r/behaviors.json");
  await mirror("/r/behaviors.schema.json");
  if (!index) {
    return;
  }
  const { items } = JSON.parse(index.toString());
  const names = (Array.isArray(items) ? items : Object.values(items)).map(
    (item) => item.item ?? item.name
  );
  await mapLimit(names, CONCURRENCY, (name) =>
    mirror(`/r/behaviors/${name}.json`)
  );
}

// --- Pages ---------------------------------------------------------------------

/**
 * The sitemap lists docs pages in `source.getPages()` order, which changes
 * from build to build. Keep the static routes first and sort the docs entries.
 */
function sortSitemap(xml) {
  const entries = xml.match(SITEMAP_URL) ?? [];
  if (entries.length === 0) {
    return xml;
  }
  const docs = (entry) => entry.includes("/docs");
  const sorted = [
    ...entries.filter((entry) => !docs(entry)),
    ...entries.filter(docs).toSorted(),
  ];
  const start = xml.indexOf(entries[0]);
  const end = xml.lastIndexOf(entries.at(-1)) + entries.at(-1).length;
  return xml.slice(0, start) + sorted.join("\n") + xml.slice(end);
}

const hash = (text) =>
  createHash("sha256").update(text).digest("hex").slice(0, 12);

/**
 * Server HTML of every sitemap page and the extra routes, the Copy Page
 * props of docs pages, and the site CSS. Returns the page paths and the
 * stylesheet href → content hash map for the browser captures.
 */
async function snapshotPages() {
  const sitemapRes = await get("/sitemap.xml");
  if (!sitemapRes) {
    return { paths: [], cssHashes: new Map() };
  }
  const sitemap = sortSitemap(sitemapRes.body.toString());
  save("sitemap.xml", sitemap);
  const sitemapPaths = [...sitemap.matchAll(LOC)].map(
    ([, loc]) => new URL(loc).pathname
  );
  const paths = [...sitemapPaths, ...EXTRA_PAGES];

  const pages = new Map();
  await mapLimit([...paths, NOT_FOUND_PAGE], CONCURRENCY, async (path) => {
    const expect = path === NOT_FOUND_PAGE ? [404] : [200];
    const res = await get(path, { expect });
    if (res) {
      pages.set(path, res.body.toString());
    }
  });

  // Stylesheets: each page's links become content hashes in its HTML, and
  // every distinct sheet goes into css/site.css once, in sorted-page order.
  const hrefs = [];
  for (const path of [...pages.keys()].sort()) {
    for (const [, href] of pages.get(path).matchAll(STYLESHEET_HREF)) {
      if (!hrefs.includes(href)) {
        hrefs.push(href);
      }
    }
  }
  const sheets = await mapLimit(hrefs, CONCURRENCY, async (href) => {
    const res = await get(href, { record: false });
    return res ? res.body.toString().replace(SOURCE_MAP, "").trim() : "";
  });
  const cssHashes = new Map(hrefs.map((href, i) => [href, hash(sheets[i])]));
  const css = sheets
    .filter(Boolean)
    .map((sheet, i) => `/* css:${hash(sheet)} (sheet ${i + 1}) */\n${sheet}`)
    .join("\n")
    .replace(CSS_RULE_END, "}\n");
  save("css/site.css", `${css.trim()}\n`);

  const copyUrls = [];
  for (const [path, html] of pages) {
    const name = path === NOT_FOUND_PAGE ? "_not-found" : pagePath(path);
    save(`html/${name}.html`, normalizeHtml(html, path, cssHashes));
    if (path.startsWith("/docs")) {
      const props = copyPageProps(html);
      if (props) {
        save(`copy-page/${name}.md`, props.page);
        copyUrls.push(`${path} ${props.url}`);
      } else {
        errors.push(`no Copy Page props in ${path}`);
      }
    }
  }
  save("copy-page/urls.txt", `${copyUrls.sort().join("\n")}\n`);
  return { paths, cssHashes };
}

/**
 * Search results come in groups (a page, then its matching headings and
 * text). Pages that score the same come out in `source.getPages()` order,
 * which changes from build to build, so the groups are sorted by page id;
 * the order inside each group is kept.
 */
function sortSearchGroups(results) {
  if (!Array.isArray(results)) {
    return results;
  }
  const groups = [];
  for (const result of results) {
    if (result.type === "page" || groups.length === 0) {
      groups.push([result]);
    } else {
      groups.at(-1).push(result);
    }
  }
  return groups
    .toSorted((a, b) => String(a[0].id).localeCompare(String(b[0].id)))
    .flat();
}

async function snapshotRoutes() {
  for (const path of REDIRECTS) {
    await get(path, { expect: [307, 308] });
  }
  // /og failed in one local build ("unsupported image format") and rendered in
  // another: save the image when it renders, and always record the outcome.
  for (const [name, path] of Object.entries(OG_IMAGES)) {
    const res = await get(path, { tolerant: true });
    if (res) {
      save(`og/${name}.png`, res.body);
    }
  }
  for (const query of SEARCH_QUERIES) {
    const path = `/api/search?query=${encodeURIComponent(query)}`;
    const res = await get(path);
    if (res) {
      const body = sortSearchGroups(JSON.parse(res.body.toString()));
      save(
        `api/search/${query.replace(NON_WORD, "-")}.json`,
        `${JSON.stringify(body, null, 2)}\n`
      );
    }
  }
}

// --- Agent CLI and checks --------------------------------------------------------

async function runTool(script, args) {
  // The CLI reads these; the snapshot passes --url and --behaviors-url.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([name]) => name !== "AGENT_URL" && name !== "EIGHTBITCN_BEHAVIORS_URL"
    )
  );
  const result = await run(process.execPath, [join(appDir, script), ...args], {
    cwd: appDir,
    env,
    timeoutMs: TOOL_TIMEOUT_MS,
  });
  if (result.timedOut) {
    errors.push(`${script} ${args.join(" ")} timed out`);
  }
  return result;
}

async function snapshotCli() {
  const cli = async (file, args) => {
    const remote =
      args[0] === "--help" ? [] : ["--url", base, "--behaviors-url", base];
    const result = await runTool("scripts/8bit-agent.mjs", [
      ...args,
      ...remote,
    ]);
    if (result.status !== 0) {
      errors.push(
        `8bit-agent ${args.join(" ")} exited ${result.status}: ${result.stderr.trim().slice(0, 300)}`
      );
    }
    // The server origin (and so its port) differs between runs.
    save(`cli/${file}`, result.stdout.replaceAll(base, "<server>"));
  };
  const calls = [
    ["help.txt", ["--help"]],
    ["list-switch.txt", ["list", CLI_REFERENCE_PAGE]],
    ["list-switch.json", ["list", CLI_REFERENCE_PAGE, "--json"]],
    ["snapshot-switch.txt", ["snapshot", CLI_REFERENCE_PAGE]],
    ["snapshot-switch.json", ["snapshot", CLI_REFERENCE_PAGE, "--json"]],
  ];
  for (const [file, args] of calls) {
    if (interrupted) {
      return;
    }
    await cli(file, args);
  }
}

async function snapshotChecks() {
  const coverage = await runTool("scripts/behaviors-coverage.mjs", [
    "--strict",
  ]);
  save(
    "checks/behaviors-coverage.txt",
    `exit ${coverage.status}\n${coverage.stdout}${coverage.stderr}`
  );
  if (interrupted) {
    return;
  }
  // Inside workDir, so an interrupted run's cleanup removes it too.
  const sizesFile = join(workDir, ".component-sizes.json");
  const sizes = await runTool("scripts/component-sizes.mjs", [
    "--json",
    sizesFile,
  ]);
  if (sizes.status === 0 && existsSync(sizesFile)) {
    save("checks/component-sizes.json", readFileSync(sizesFile));
  } else {
    errors.push(`size:components exited ${sizes.status}`);
  }
  rmSync(sizesFile, { force: true });
}

/** True when any r/ file differs from, or is missing in, the base snapshot. */
function registryDiffers(baseName) {
  const baseDir = snapshotPath(baseName);
  if (!existsSync(join(baseDir, "r"))) {
    return true;
  }
  const list = (dir) =>
    readdirSync(join(dir, "r"), { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
      .sort();
  const mine = list(workDir);
  const theirs = list(baseDir);
  return (
    mine.join("\n") !== theirs.join("\n") ||
    mine.some(
      (path) =>
        !readFileSync(join(workDir, path)).equals(
          readFileSync(join(baseDir, path))
        )
    )
  );
}

// --- Main ----------------------------------------------------------------------

async function snapshotBrowser({ paths, cssHashes }) {
  if (!(parts.dom || parts.screens)) {
    return;
  }
  const themes = themeIds(readFileSync(join(appDir, "lib/themes.ts"), "utf8"));
  await captureBrowser({ base, paths, themes, parts, cssHashes, save, errors });
}

async function snapshotInstall() {
  if (!parts.install && installBase && registryDiffers(installBase)) {
    console.log(
      `registry output differs from ${installBase}: running the install smoke test`
    );
    parts.install = true;
  }
  if (parts.install) {
    await captureInstall({
      base,
      save,
      errors,
      log: (text) => appendFileSync(join(workDir, INSTALL_LOG), `${text}\n`),
    });
  }
}

/** Every capture step in order; stops between steps once interrupted. */
async function capture() {
  let pages;
  const steps = [
    async () => {
      for (const path of [
        "/llms.txt",
        "/llms-full.txt",
        "/design.md",
        "/robots.txt",
      ]) {
        await mirror(path);
      }
    },
    snapshotRegistry,
    snapshotBehaviors,
    async () => {
      pages = await snapshotPages();
    },
    snapshotRoutes,
    snapshotCli,
    () => (parts.checks ? snapshotChecks() : null),
    () => snapshotBrowser(pages),
    snapshotInstall,
    () => save("headers.txt", `${responses.sort().join("\n")}\n`),
  ];
  for (const step of steps) {
    if (interrupted) {
      return;
    }
    await step();
  }
}

async function main() {
  const started = Date.now();
  const server = givenUrl
    ? null
    : await startServer({ appDir, port, logFile: join(workDir, SERVER_LOG) });
  try {
    await capture();
  } finally {
    await server?.stop();
  }
  if (interrupted) {
    return;
  }

  const buildIdFile = join(appDir, ".next/BUILD_ID");
  const meta = {
    guard: GUARD_VERSION,
    name: label,
    sha: git("rev-parse", "HEAD"),
    dirty,
    appDir,
    parts: Object.keys(parts).filter((part) => parts[part]),
    host: hostname(),
    url: base,
    buildId: existsSync(buildIdFile) ? readFileSync(buildIdFile, "utf8") : null,
    createdAt: new Date().toISOString(),
    seconds: Math.round((Date.now() - started) / 1000),
    counts,
    errors,
  };
  save(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const groups = Object.entries(counts)
    .map(([group, n]) => `${group} ${n}`)
    .join(", ");
  if (errors.length > 0) {
    console.error(
      `golden snapshot ${label} FAILED with ${errors.length} error(s); partial output kept at ${workDir}\n  ${errors.slice(0, 20).join("\n  ")}`
    );
    process.exit(1);
  }
  rmSync(outDir, { recursive: true, force: true });
  renameSync(workDir, outDir);
  console.log(
    `golden snapshot ${label} [${meta.parts.join(", ")}]: ${total} files (${groups}) in ${meta.seconds}s`
  );
  console.log(outDir);
}

main().catch(async (error) => {
  if (interrupted) {
    return;
  }
  await Promise.allSettled([stopAll(), closeBrowsers()]);
  cleanupInstall();
  console.error(error.message ?? error);
  console.error(`partial output kept at ${workDir}`);
  process.exit(1);
});
