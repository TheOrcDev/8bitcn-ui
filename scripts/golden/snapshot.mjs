#!/usr/bin/env node
// Golden-output snapshot: everything a user receives from a production build,
// saved as files so two refs can be compared with scripts/golden/diff.mjs.
//
//   pnpm build && pnpm golden:snapshot           start `next start` on :3721
//   pnpm golden:snapshot --url http://127.0.0.1:3722   use a running server
//
// Options:
//   --out <dir>    snapshot folder (default: $GOLDEN_DIR/<short sha>[-dirty])
//   --name <name>  folder name under $GOLDEN_DIR instead of the sha
//   --port <n>     port for the server it starts (default 3721)
//   --force        replace an existing snapshot folder
//
// $GOLDEN_DIR defaults to ~/projects/8bitcn-ui-artifacts/halve-code/golden.
//
// What it writes (paths mirror the URL):
//   r/registry.json, r/<item>.json, r/radix/<item>.json, r/legacy-<item>.json
//                       registry JSON as served, raw bytes
//   r/behaviors.json, r/behaviors.schema.json, r/behaviors/<item>.json
//   llms.txt, llms-full.txt, design.md, robots.txt
//   sitemap.xml         as served, docs entries sorted (their order changes
//                       from build to build)
//   copy-page/<docs path>.md   the text the docs Copy Page button copies
//   html/<path>.html    server HTML of every sitemap page, normalized: build
//                       hashes, chunk scripts, the RSC payload, nonces and
//                       React ids are stripped, one tag per line
//   css/site.css        every stylesheet those pages load, one rule per line
//   cli/*.txt           8bit-agent.mjs --help and `list` on a reference page
//   meta.json           ref, sha, time, counts (ignored by the diff)
//   server.log          output of the server it started (ignored by the diff)
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { argValue, goldenDir, META_FILE, SERVER_LOG } from "./shared.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const argv = process.argv.slice(2);
const DEFAULT_PORT = 3721;
const CONCURRENCY = 8;
const FETCH_TIMEOUT_MS = 60_000;
const SERVER_READY_TIMEOUT_MS = 60_000;
const CLI_TIMEOUT_MS = 180_000;
const CLI_REFERENCE_PAGE = "/docs/components/switch";

const LOC = /<loc>([^<]+)<\/loc>/g;
const FLIGHT_SCRIPT =
  /<script>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g;
const SCRIPT_TAG = /<script\b[^>]*>[\s\S]*?<\/script>/g;
const NEXT_SCRIPT_BODY = /__next_f|\$RC|\$RS|\$RV|\$RX/;
const PRELOAD_LINK = /<link\b[^>]*\brel="(?:preload|modulepreload)"[^>]*>/g;
const STYLESHEET_HREF =
  /<link\b[^>]*\brel="stylesheet"[^>]*\bhref="(\/_next\/static\/[^"]+)"/g;
const STYLESHEET_LINK =
  /<link\b[^>]*\brel="stylesheet"[^>]*\/_next\/static\/[^>]*>/g;
const NEXT_STATIC = /\/_next\/static\/[^"'\s),\\]+/g;
const HASHED_QUERY = /\?([\w-]+)\.[0-9a-z]{8,}\.(\w+)/g;
const NONCE = /\snonce="[^"]*"/g;
const REACT_ID = /_R_[0-9a-zA-Z]+_|«[0-9a-zA-Z]+»|:R[0-9a-zA-Z]+:/g;
const TAG_BOUNDARY = />\s*</g;
const SEGMENT_START = /<div hidden(?:="")? id="S:(\d+)">/g;
const DIV_TAG = /<(\/?)div[\s>]/g;
const CSS_RULE_END = /\}(?!\s*\n)/g;
const SOURCE_MAP = /\/\*# sourceMappingURL=[^*]*\*\//g;
const JSON_ROW = /^[[{"]/;
const HEX_ID = /^[0-9a-f]+$/;
const HTTP_URL = /^https?:\/\//;
const LEGACY_PREFIX = /^legacy-/;
const SITEMAP_URL = /<url>[\s\S]*?<\/url>/g;
const TRAILING_SLASHES = /\/+$/;

// --- Arguments and output folder -------------------------------------------

function git(...args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : "";
}

const sha = git("rev-parse", "--short", "HEAD");
const dirty = git("status", "--porcelain", "--untracked-files=no") !== "";
const label = argValue(argv, "--name") ?? `${sha}${dirty ? "-dirty" : ""}`;
const outDir = argValue(argv, "--out") ?? join(goldenDir, label);
const port = Number(argValue(argv, "--port") ?? DEFAULT_PORT);
const givenUrl = argValue(argv, "--url");
const base = (givenUrl ?? `http://127.0.0.1:${port}`).replace(
  TRAILING_SLASHES,
  ""
);

if (existsSync(outDir) && !argv.includes("--force")) {
  console.error(`${outDir} exists; pass --force to replace it.`);
  process.exit(2);
}

const workDir = `${outDir}.partial`;
rmSync(workDir, { recursive: true, force: true });

const counts = {};
const errors = [];

function save(relPath, data) {
  const file = join(workDir, relPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data);
  const group = relPath.split("/")[0];
  counts[group] = (counts[group] ?? 0) + 1;
}

// --- Server ------------------------------------------------------------------

let server;

async function startServer() {
  if (!existsSync(join(root, ".next/BUILD_ID"))) {
    throw new Error("No production build: run `pnpm build` first.");
  }
  mkdirSync(workDir, { recursive: true });
  const log = openSync(join(workDir, SERVER_LOG), "w");
  server = spawn(
    join(root, "node_modules/.bin/next"),
    ["start", "-p", String(port)],
    { cwd: root, stdio: ["ignore", log, log], detached: true }
  );
  const deadline = Date.now() + SERVER_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${base}/robots.txt`);
      if (res.ok) {
        return;
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`next start on :${port} not ready after 60s`);
}

function stopServer() {
  if (server?.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      // Already gone.
    }
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    stopServer();
    process.exit(130);
  });
}

// --- Fetching ----------------------------------------------------------------

/** GET a path; returns the body Buffer, or null on 404 when `optional`. */
async function get(path, { optional = false } = {}) {
  const res = await fetch(`${base}${path}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (res.status === 404 && optional) {
    return null;
  }
  if (!res.ok) {
    errors.push(`${res.status} ${path}`);
    return null;
  }
  return Buffer.from(await res.arrayBuffer());
}

async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index], index);
    }
  };
  await Promise.all(Array.from({ length: limit }, worker));
  return results;
}

/** Fetch `path` and save it under the same relative path. */
async function mirror(path, options) {
  const body = await get(path, options);
  if (body) {
    save(path.slice(1), body);
  }
  return body;
}

// --- Registry ------------------------------------------------------------------

async function snapshotRegistry() {
  const index = await mirror("/r/registry.json");
  const names = JSON.parse(index.toString()).items.map((item) => item.name);
  await mapLimit(names, CONCURRENCY, (name) => mirror(`/r/${name}.json`));

  // Radix versions and legacy aliases aren't listed in the index: probe every
  // base name and keep what the server answers.
  const baseNames = [
    ...new Set(names.map((name) => name.replace(LEGACY_PREFIX, ""))),
  ];
  const probes = baseNames.flatMap((name) => [
    `/r/radix/${name}.json`,
    `/r/legacy-${name}.json`,
  ]);
  const unlisted = probes.filter(
    (path) => !names.includes(path.slice(3, -".json".length))
  );
  await mapLimit(unlisted, CONCURRENCY, (path) =>
    mirror(path, { optional: true })
  );
}

async function snapshotBehaviors() {
  const index = await mirror("/r/behaviors.json");
  await mirror("/r/behaviors.schema.json");
  const { items } = JSON.parse(index.toString());
  const names = (Array.isArray(items) ? items : Object.values(items)).map(
    (item) => item.item ?? item.name
  );
  await mapLimit(names, CONCURRENCY, (name) =>
    mirror(`/r/behaviors/${name}.json`)
  );
}

// --- Pages ---------------------------------------------------------------------

/** Concatenated RSC payload from the inline `self.__next_f.push` scripts. */
function flightPayload(html) {
  let payload = "";
  for (const [, args] of html.matchAll(FLIGHT_SCRIPT)) {
    const [kind, chunk] = JSON.parse(args);
    if (kind === 1) {
      payload += chunk;
    }
  }
  return Buffer.from(payload);
}

/** RSC rows by id: text rows (`T<len>,`) as strings, others as raw lines. */
function flightRows(buf) {
  const rows = new Map();
  let pos = 0;
  while (pos < buf.length) {
    const colon = buf.indexOf(":", pos);
    if (colon === -1) {
      break;
    }
    const id = buf.subarray(pos, colon).toString();
    if (!HEX_ID.test(id)) {
      // Not at a row start; skip to the next line.
      const nl = buf.indexOf("\n", pos);
      pos = nl === -1 ? buf.length : nl + 1;
      continue;
    }
    if (buf[colon + 1] === "T".charCodeAt(0)) {
      const comma = buf.indexOf(",", colon);
      const length = Number.parseInt(
        buf.subarray(colon + 2, comma).toString(),
        16
      );
      rows.set(id, {
        text: buf.subarray(comma + 1, comma + 1 + length).toString(),
      });
      pos = comma + 1 + length;
      continue;
    }
    const nl = buf.indexOf("\n", colon);
    const end = nl === -1 ? buf.length : nl;
    rows.set(id, { line: buf.subarray(colon + 1, end).toString() });
    pos = end + 1;
  }
  return rows;
}

function resolveFlightString(value, rows) {
  if (value.startsWith("$$")) {
    return value.slice(1);
  }
  if (value.startsWith("$")) {
    const row = rows.get(value.slice(1));
    if (row?.text !== undefined) {
      return row.text;
    }
  }
  return value;
}

/** Finds the DocsCopyPage props `{ page, url }` anywhere in a JSON value. */
function findCopyPageProps(value) {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findCopyPageProps(entry);
      if (found) {
        return found;
      }
    }
    return null;
  }
  if (value && typeof value === "object") {
    if (
      typeof value.page === "string" &&
      typeof value.url === "string" &&
      HTTP_URL.test(value.url)
    ) {
      return value;
    }
    return findCopyPageProps(Object.values(value));
  }
  return null;
}

/** The markdown the Copy Page button copies, read from the page's RSC data. */
function copyPageText(html) {
  const rows = flightRows(flightPayload(html));
  for (const row of rows.values()) {
    if (row.line && JSON_ROW.test(row.line)) {
      let parsed;
      try {
        parsed = JSON.parse(row.line);
      } catch {
        continue;
      }
      const props = findCopyPageProps(parsed);
      if (props) {
        return resolveFlightString(props.page, rows);
      }
    }
  }
  return null;
}

/** Stable placeholders for React useId values, numbered by first use. */
function normalizeReactIds(html) {
  const ids = new Map();
  return html.replace(REACT_ID, (id) => {
    if (!ids.has(id)) {
      ids.set(id, `_R${ids.size}_`);
    }
    return ids.get(id);
  });
}

/** Index just past the `</div>` that closes the div opened at `start`. */
function closingDivEnd(html, start) {
  DIV_TAG.lastIndex = start;
  let depth = 0;
  for (let match = DIV_TAG.exec(html); match; match = DIV_TAG.exec(html)) {
    depth += match[1] === "/" ? -1 : 1;
    if (depth === 0) {
      // `</div>` matched with its `>`; `<div ` would need the rest of the tag.
      return html.indexOf(">", match.index) + 1;
    }
  }
  return html.length;
}

/**
 * Streamed Suspense content arrives as `<div hidden id="S:n">` segments in
 * whatever order the server finished them. Collect the top-level ones and put
 * them back, sorted by id, where the first one was.
 */
function sortStreamedSegments(html) {
  const segments = [];
  let rest = "";
  let firstAt = -1;
  let cursor = 0;
  SEGMENT_START.lastIndex = 0;
  for (
    let match = SEGMENT_START.exec(html);
    match;
    match = SEGMENT_START.exec(html)
  ) {
    const end = closingDivEnd(html, match.index);
    rest += html.slice(cursor, match.index);
    if (firstAt === -1) {
      firstAt = rest.length;
    }
    segments.push({ id: Number(match[1]), text: html.slice(match.index, end) });
    cursor = end;
    SEGMENT_START.lastIndex = end;
  }
  if (segments.length === 0) {
    return html;
  }
  rest += html.slice(cursor);
  const sorted = segments
    .toSorted((a, b) => a.id - b.id)
    .map((segment) => segment.text)
    .join("");
  return rest.slice(0, firstAt) + sorted + rest.slice(firstAt);
}

function normalizeHtml(html) {
  const stripped = sortStreamedSegments(html)
    .replace(SCRIPT_TAG, (tag) =>
      tag.includes("/_next/static/") || NEXT_SCRIPT_BODY.test(tag) ? "" : tag
    )
    .replace(PRELOAD_LINK, "")
    .replace(STYLESHEET_LINK, "")
    .replace(NONCE, "")
    .replace(NEXT_STATIC, "/_next/static/*")
    .replace(HASHED_QUERY, "?$1.*.$2");
  return `${normalizeReactIds(stripped).replace(TAG_BOUNDARY, ">\n<").trim()}\n`;
}

function pagePath(pathname) {
  return pathname === "/" ? "index" : pathname.slice(1);
}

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

async function snapshotPages() {
  const body = await get("/sitemap.xml");
  const sitemap = sortSitemap(body.toString());
  save("sitemap.xml", sitemap);
  const paths = [...sitemap.matchAll(LOC)].map(
    ([, loc]) => new URL(loc).pathname
  );
  const stylesheets = [];

  await mapLimit(paths, CONCURRENCY, async (path) => {
    const body = await get(path);
    if (!body) {
      return;
    }
    const html = body.toString();
    save(`html/${pagePath(path)}.html`, normalizeHtml(html));
    for (const [, href] of html.matchAll(STYLESHEET_HREF)) {
      stylesheets.push({ path, href });
    }
    if (path.startsWith("/docs")) {
      const text = copyPageText(html);
      if (text === null) {
        errors.push(`no Copy Page text in ${path}`);
      } else {
        save(`copy-page/${pagePath(path)}.md`, text);
      }
    }
  });

  // Every distinct stylesheet once, in the order of the sorted pages.
  const ordered = stylesheets
    .toSorted((a, b) => a.path.localeCompare(b.path))
    .map(({ href }) => href);
  const hrefs = [...new Set(ordered)];
  const sheets = await mapLimit(hrefs, CONCURRENCY, (href) => get(href));
  const css = sheets
    .filter(Boolean)
    .map((sheet) => sheet.toString().replace(SOURCE_MAP, "").trim())
    .join("\n")
    .replace(CSS_RULE_END, "}\n");
  save("css/site.css", `${css.trim()}\n`);
}

// --- Agent CLI -----------------------------------------------------------------

function runCli(args) {
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts/8bit-agent.mjs"), ...args],
    {
      cwd: root,
      encoding: "utf8",
      input: "",
      timeout: CLI_TIMEOUT_MS,
      env: { ...process.env, AGENT_URL: base, EIGHTBITCN_BEHAVIORS_URL: base },
    }
  );
  if (result.status !== 0) {
    errors.push(
      `8bit-agent ${args.join(" ")} exited ${result.status}: ${(result.stderr ?? "").trim().slice(0, 300)}`
    );
  }
  return result.stdout ?? "";
}

function snapshotCli() {
  save("cli/help.txt", runCli(["--help"]));
  save("cli/list-switch.txt", runCli(["list", CLI_REFERENCE_PAGE]));
  save("cli/list-switch.json", runCli(["list", CLI_REFERENCE_PAGE, "--json"]));
}

// --- Main ----------------------------------------------------------------------

async function main() {
  const started = Date.now();
  if (!givenUrl) {
    await startServer();
  }
  try {
    for (const path of [
      "/llms.txt",
      "/llms-full.txt",
      "/design.md",
      "/robots.txt",
    ]) {
      await mirror(path);
    }
    await snapshotRegistry();
    await snapshotBehaviors();
    await snapshotPages();
    snapshotCli();
  } finally {
    stopServer();
  }

  const buildIdFile = join(root, ".next/BUILD_ID");
  const meta = {
    name: label,
    sha: git("rev-parse", "HEAD"),
    dirty,
    url: base,
    buildId: existsSync(buildIdFile) ? readFileSync(buildIdFile, "utf8") : null,
    createdAt: new Date().toISOString(),
    seconds: Math.round((Date.now() - started) / 1000),
    counts,
    errors,
  };
  save(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);

  rmSync(outDir, { recursive: true, force: true });
  renameSync(workDir, outDir);

  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const groups = Object.entries(counts)
    .map(([group, n]) => `${group} ${n}`)
    .join(", ");
  console.log(
    `golden snapshot ${label}: ${total} files (${groups}) in ${meta.seconds}s`
  );
  console.log(outDir);
  if (errors.length > 0) {
    console.error(
      `${errors.length} error(s):\n  ${errors.slice(0, 20).join("\n  ")}`
    );
    process.exit(1);
  }
}

main().catch((error) => {
  stopServer();
  console.error(error);
  process.exit(1);
});
