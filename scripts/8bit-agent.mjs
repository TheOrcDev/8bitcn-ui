#!/usr/bin/env node
/**
 * 8bitcn Agent CLI — check 8bitcn components on a running dev server through
 * the UI SDK agent bridge (`window.__8bitcn`), without Playwright scripts or
 * screenshots.
 *
 * Usage:
 *   node scripts/8bit-agent.mjs snapshot [path] [--text] [--json]
 *   node scripts/8bit-agent.mjs list [path] [--json]
 *   node scripts/8bit-agent.mjs run [path] <item[/behavior-id]> [--input k=v] [--text] [--json]
 *   node scripts/8bit-agent.mjs act [path] '<action> "<ref>" [args...]' ... [--steps '<json>'] [--text] [--json]
 *   node scripts/8bit-agent.mjs query [path] [--within <ref>] [--filter <text>] [--kind <kind>] [--closed] [--json]
 *
 * Options:
 *   --url <origin>           Dev server origin (default: AGENT_URL or http://localhost:3000)
 *   --behaviors-url <origin> Registry origin for /r/behaviors/*.json (auto-detected from components.json)
 *   --timeout <ms>           Timeout waiting for page/bridge (default: 10000)
 *   --text                   Include compact visible <main> text
 *   --json                   Output compact JSON instead of terse text
 *
 * Needs Node 20.10+ (Next.js 16 needs 20.9+). It uses Playwright when the
 * project has it; otherwise it drives Chrome over CDP with Node's built-in
 * WebSocket (Node 22+), re-running itself with --experimental-websocket on
 * Node 20.10 to 21.
 */

import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const DEFAULT_URL = process.env.AGENT_URL ?? "http://localhost:3000";
const DEFAULT_BEHAVIORS_URL = "https://www.8bitcn.com";
const DEFAULT_TIMEOUT_MS = 10_000;
const TRAILING_SLASH = /\/+$/;
const REGISTRY_SUFFIX = /\/r\/\{name\}\.json$/;
const WS_LISTEN_RE = /DevTools listening on (ws:\/\/[^\s]+)/;
const NUMBER_RE = /^-?\d+(?:\.\d+)?$/;
const WHITESPACE_RE = /\s+/g;

const STATE_KEYS = [
  "value",
  "checked",
  "open",
  "pressed",
  "selected",
  "disabled",
  "offPage",
];

// ---------------------------------------------------------------------------
// Argument parsing
// ---------------------------------------------------------------------------

const BOOL_FLAGS = {
  "--closed": "closed",
  "--json": "json",
  "--text": "text",
};

const VALUE_FLAGS = {
  "--behaviors-url": "behaviorsUrl",
  "--filter": "filter",
  "--kind": "kind",
  "--steps": "stepsJson",
  "--url": "url",
  "--within": "within",
};

function parseArgs(argv) {
  const flags = {
    behaviorsUrl: undefined,
    closed: false,
    filter: undefined,
    inputs: {},
    json: false,
    kind: undefined,
    stepsJson: undefined,
    text: false,
    timeout: DEFAULT_TIMEOUT_MS,
    url: DEFAULT_URL,
    within: undefined,
  };
  const positional = [];
  let i = 0;

  while (i < argv.length) {
    const arg = argv[i++];
    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    } else if (arg in BOOL_FLAGS) {
      flags[BOOL_FLAGS[arg]] = true;
    } else if (arg in VALUE_FLAGS) {
      flags[VALUE_FLAGS[arg]] = argv[i++];
    } else if (arg === "--timeout") {
      flags.timeout = Number(argv[i++]) || DEFAULT_TIMEOUT_MS;
    } else if (arg === "--input") {
      const pair = argv[i++] ?? "";
      const eq = pair.indexOf("=");
      if (eq > 0) {
        flags.inputs[pair.slice(0, eq)] = coerceValue(pair.slice(eq + 1));
      }
    } else {
      positional.push(arg);
    }
  }

  return { command: positional[0], rest: positional.slice(1), flags };
}

function printHelp() {
  console.log(`8bitcn agent CLI — drive and verify 8bitcn components via window.__8bitcn

Commands:
  snapshot [path]                       Compact snapshot of UI SDK components on page
  list [path]                           List mounted/installed 8bitcn items & behaviors
  run [path] <item[/id]> [--input k=v]  Run published behaviors for an item
  act [path] <step...>                  Run one or more act() steps and print result + snapshot
  query [path] [--within R] [--kind K]  Query components or list choices

Step syntax for act:
  'press "Open settings"'
  'setValue "Display name" "Player One"'
  'setChecked "Email notifications" true'
  'select "Select Difficulty" "Hard"'

Flags:
  --url <origin>           Dev server origin (default: ${DEFAULT_URL})
  --behaviors-url <origin> Registry origin for behaviors JSON
  --text                   Include compact visible <main> text
  --json                   Compact JSON output`);
}

function coerceValue(raw) {
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  if (raw === "null") {
    return null;
  }
  if (NUMBER_RE.test(raw)) {
    return Number(raw);
  }
  return raw;
}

const TOKEN_RE = /"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)'|(\S+)/g;
const UNESCAPE_RE = /\\(.)/g;

function tokenizeStep(input) {
  const tokens = [];
  for (const match of input.matchAll(TOKEN_RE)) {
    if (match[1] !== undefined) {
      tokens.push({
        value: match[1].replace(UNESCAPE_RE, "$1"),
        quoted: true,
      });
    } else if (match[2] !== undefined) {
      tokens.push({
        value: match[2].replace(UNESCAPE_RE, "$1"),
        quoted: true,
      });
    } else if (match[3] !== undefined) {
      tokens.push({ value: match[3], quoted: false });
    }
  }
  return tokens;
}

function parseStepString(raw) {
  const tokens = tokenizeStep(raw);
  if (tokens.length < 2) {
    throw new Error(
      `Invalid step "${raw}". Expected: '<action> "<ref>" [args...]'`
    );
  }
  let action = tokens[0].value;
  if (action === "select") {
    action = "setValue";
  }
  const ref = tokens[1].value;
  const args = tokens
    .slice(2)
    .map((t) => (t.quoted ? t.value : coerceValue(t.value)));
  return args.length > 0 ? { ref, action, args } : { ref, action };
}

// ---------------------------------------------------------------------------
// Project discovery (components.json + components/ui/8bit)
// ---------------------------------------------------------------------------

function detectBehaviorsBaseUrl(override) {
  if (override) {
    return override.replace(TRAILING_SLASH, "");
  }
  if (process.env.EIGHTBITCN_BEHAVIORS_URL) {
    return process.env.EIGHTBITCN_BEHAVIORS_URL.replace(TRAILING_SLASH, "");
  }
  const configPath = join(process.cwd(), "components.json");
  if (existsSync(configPath)) {
    try {
      const cfg = JSON.parse(readFileSync(configPath, "utf8"));
      const reg = cfg?.registries?.["@8bitcn"];
      if (typeof reg === "string" && reg.startsWith("http")) {
        return reg.replace(REGISTRY_SUFFIX, "").replace(TRAILING_SLASH, "");
      }
    } catch {
      // Fall back to default.
    }
  }
  return DEFAULT_BEHAVIORS_URL;
}

function discoverInstalledItems() {
  const items = new Set();
  const base = join(process.cwd(), "components/ui/8bit");
  const dirs = [base, join(base, "blocks")];
  for (const dir of dirs) {
    if (!existsSync(dir)) {
      continue;
    }
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".tsx")) {
        items.add(entry.name.slice(0, -4));
      }
    }
  }
  return [...items].sort();
}

async function fetchBehaviorSpec(item, baseUrl) {
  const url = `${baseUrl}/r/behaviors/${encodeURIComponent(item)}.json`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return null;
    }
    return await res.json();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Headless browser driver (Playwright if installed, else zero-dep CDP)
// ---------------------------------------------------------------------------

async function tryImportPlaywright() {
  for (const mod of ["playwright", "playwright-core", "@playwright/test"]) {
    try {
      const loaded = await import(mod);
      if (loaded.chromium) {
        return loaded.chromium;
      }
    } catch {
      // Try next.
    }
  }
  return null;
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_PATH,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);

  for (const path of candidates) {
    if (existsSync(path)) {
      return path;
    }
  }

  const pwCache = join(homedir(), ".cache/ms-playwright");
  if (existsSync(pwCache)) {
    for (const entry of readdirSync(pwCache).sort().reverse()) {
      if (!entry.startsWith("chromium")) {
        continue;
      }
      for (const rel of [
        "chrome-linux64/chrome",
        "chrome-linux/chrome",
        "chrome-headless-shell-linux64/chrome-headless-shell",
      ]) {
        const full = join(pwCache, entry, rel);
        if (existsSync(full)) {
          return full;
        }
      }
    }
  }
  return null;
}

const WEBSOCKET_FLAG = "--experimental-websocket";

/** Node 20.10+ and 21 have the WebSocket client behind a flag; 22+ by default. */
function hasWebSocketFlag() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  return major === 21 || (major === 20 && minor >= 10);
}

/**
 * The CDP fallback needs a global WebSocket. Without one, re-run this command
 * with the flag where Node has it (nothing has happened yet), or explain.
 */
function ensureWebSocket() {
  if (typeof globalThis.WebSocket === "function") {
    return;
  }
  if (hasWebSocketFlag() && !process.execArgv.includes(WEBSOCKET_FLAG)) {
    const { status } = spawnSync(
      process.execPath,
      [WEBSOCKET_FLAG, ...process.execArgv, ...process.argv.slice(1)],
      { stdio: "inherit" }
    );
    process.exit(status ?? 1);
  }
  throw new Error(
    `Without Playwright this needs Node's built-in WebSocket (Node 22+, or 20.10+ with ${WEBSOCKET_FLAG}); this is ${process.version}. Upgrade Node, or add playwright-core to the project.`
  );
}

async function withCdpPage(url, timeoutMs, fn) {
  ensureWebSocket();
  const chrome = findChromeBinary();
  if (!chrome) {
    throw new Error(
      "No browser found. Install playwright-core or Chromium, or set CHROME_PATH."
    );
  }

  const userDataDir = mkdtempSync(join(tmpdir(), "8bit-agent-"));
  const proc = spawn(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  let ws;
  try {
    const browserWsUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("Timed out starting headless browser")),
        timeoutMs
      );
      let buf = "";
      proc.stderr.on("data", (chunk) => {
        buf += chunk.toString();
        const match = buf.match(WS_LISTEN_RE);
        if (match) {
          clearTimeout(timer);
          resolve(match[1]);
        }
      });
      proc.once("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Headless browser exited early (code ${code})`));
      });
    });

    const port = new URL(browserWsUrl).port;
    const targets = await (
      await fetch(`http://127.0.0.1:${port}/json/list`)
    ).json();
    const pageTarget = targets.find((t) => t.type === "page") ?? targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("Could not find CDP page target");
    }

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", () => resolve(), { once: true });
      ws.addEventListener("error", (e) => reject(e), { once: true });
    });

    let nextId = 1;
    const pending = new Map();
    const listeners = new Map();

    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) {
          reject(new Error(msg.error.message ?? "CDP error"));
        } else {
          resolve(msg.result);
        }
      } else if (msg.method && listeners.has(msg.method)) {
        for (const cb of listeners.get(msg.method)) {
          cb(msg.params);
        }
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`CDP timeout on ${method}`));
        }, timeoutMs);
        pending.set(id, {
          resolve: (v) => {
            clearTimeout(timer);
            resolve(v);
          },
          reject: (e) => {
            clearTimeout(timer);
            reject(e);
          },
        });
        ws.send(JSON.stringify({ id, method, params }));
      });

    await send("Page.enable");
    const loaded = new Promise((resolve) => {
      const list = listeners.get("Page.loadEventFired") ?? [];
      list.push(() => resolve());
      listeners.set("Page.loadEventFired", list);
    });
    await send("Page.navigate", { url });
    let loadTimer;
    try {
      await Promise.race([
        loaded,
        new Promise((_, reject) => {
          loadTimer = setTimeout(
            () => reject(new Error(`Timed out loading ${url}`)),
            timeoutMs
          );
        }),
      ]);
    } finally {
      clearTimeout(loadTimer);
    }

    const evaluate = async (expression) => {
      const res = await send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (res.exceptionDetails) {
        const desc =
          res.exceptionDetails.exception?.description ??
          res.exceptionDetails.text ??
          "Evaluation failed";
        throw new Error(desc);
      }
      return res.result?.value;
    };

    return await fn({ evaluate });
  } finally {
    try {
      ws?.close();
    } catch {
      // Ignore close error.
    }
    proc.kill("SIGKILL");
    rmSync(userDataDir, { recursive: true, force: true });
  }
}

async function withPage(url, timeoutMs, fn) {
  const chromium = await tryImportPlaywright();
  if (!chromium) {
    return withCdpPage(url, timeoutMs, fn);
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "networkidle", timeout: timeoutMs });
    return await fn({
      evaluate: (expression) => page.evaluate(`(${expression})`),
    });
  } finally {
    await browser.close();
  }
}

async function waitForBridge(driver, timeoutMs, url) {
  const ready = await driver.evaluate(`(async () => {
    const deadline = Date.now() + ${timeoutMs};
    while (Date.now() < deadline) {
      // The 8bitcn docs load the bridge on first use: until then the agent is
      // a stub whose snapshot() is a promise. Reading it starts the load.
      const agent = window.__8bitcn?.agent;
      if (agent && typeof agent.snapshot()?.then !== "function") return true;
      await new Promise((r) => setTimeout(r, 50));
    }
    return false;
  })()`);
  if (!ready) {
    throw new Error(
      `Bridge not found on ${url}. Render <AgentBridge /> (components/ui/8bit/agent.tsx) in your root layout.`
    );
  }
}

// ---------------------------------------------------------------------------
// Compact formatting (minimizes agent token cost)
// ---------------------------------------------------------------------------

function formatEntry(entry) {
  if (entry.ref === "more") {
    return `... +${entry.more ?? "?"} more`;
  }
  if (entry.ref === "closed") {
    return `closed: ${(entry.closed ?? []).join(", ")}`;
  }
  const parts = [entry.ref, entry.component];
  if (entry.label) {
    parts.push(JSON.stringify(entry.label));
  }
  for (const key of STATE_KEYS) {
    if (entry[key] !== undefined && entry[key] !== false) {
      parts.push(`${key}=${JSON.stringify(entry[key])}`);
    } else if ((key === "open" || key === "checked") && entry[key] === false) {
      parts.push(`${key}=false`);
    }
  }
  if (Array.isArray(entry.actions) && entry.actions.length > 0) {
    parts.push(`[${entry.actions.join(",")}]`);
  }
  return parts.join(" ");
}

function formatSnapshotLines(entries) {
  return entries.map(formatEntry);
}

function normalizeText(text) {
  return String(text ?? "")
    .replace(WHITESPACE_RE, " ")
    .trim();
}

function resolvePageUrl(baseOrigin, pathArg) {
  if (
    pathArg &&
    (pathArg.startsWith("http://") || pathArg.startsWith("https://"))
  ) {
    return pathArg;
  }
  const cleanOrigin = baseOrigin.replace(TRAILING_SLASH, "");
  if (!pathArg) {
    return `${cleanOrigin}/`;
  }
  const cleanPath = pathArg.startsWith("/") ? pathArg : `/${pathArg}`;
  return `${cleanOrigin}${cleanPath}`;
}

// ---------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------

async function cmdSnapshot(rest, flags) {
  const pathArg = rest[0] ?? "/";
  const url = resolvePageUrl(flags.url, pathArg);

  const data = await withPage(url, flags.timeout, async (driver) => {
    await waitForBridge(driver, flags.timeout, url);
    return driver.evaluate(`(() => {
      const snapshot = window.__8bitcn.agent.snapshot();
      const text = ${flags.text ? '(document.querySelector("main") ?? document.body).innerText' : "undefined"};
      return { path: location.pathname, snapshot, text };
    })()`);
  });

  if (flags.json) {
    console.log(JSON.stringify(data));
    return;
  }
  console.log(`${data.path} (${data.snapshot.length} components)`);
  for (const line of formatSnapshotLines(data.snapshot)) {
    console.log(line);
  }
  if (flags.text && data.text) {
    console.log(`text: ${normalizeText(data.text)}`);
  }
}

async function cmdList(rest, flags) {
  const pathArg = rest[0] ?? "/";
  const url = resolvePageUrl(flags.url, pathArg);
  const behaviorsUrl = detectBehaviorsBaseUrl(flags.behaviorsUrl);
  const installed = discoverInstalledItems();

  const pageData = await withPage(url, flags.timeout, async (driver) => {
    await waitForBridge(driver, flags.timeout, url);
    return driver.evaluate(`(() => {
      const snapshot = window.__8bitcn.agent.snapshot();
      const mounted = [...new Set(
        snapshot
          .filter((e) => e.ref !== "more" && e.ref !== "closed" && e.component)
          .map((e) => e.component)
      )].sort();
      return { path: location.pathname, mounted };
    })()`);
  });

  const candidates = [...new Set([...pageData.mounted, ...installed])].sort();
  const specs = (
    await Promise.all(
      candidates.map(async (item) => ({
        item,
        spec: await fetchBehaviorSpec(item, behaviorsUrl),
      }))
    )
  ).filter((entry) => entry.spec !== null);

  const output = {
    path: pageData.path,
    mounted: pageData.mounted,
    installed,
    behaviors: specs.map(({ item, spec }) => ({
      item,
      ids: spec.behaviors.filter((b) => !b.ciOnly).map((b) => b.id),
    })),
  };

  if (flags.json) {
    console.log(JSON.stringify(output));
    return;
  }
  console.log(output.path);
  console.log(`mounted: ${output.mounted.join(", ") || "(none)"}`);
  if (installed.length > 0) {
    console.log(`installed: ${installed.join(", ")}`);
  }
  if (output.behaviors.length === 0) {
    console.log("behaviors: (none)");
    return;
  }
  console.log("behaviors:");
  for (const entry of output.behaviors) {
    console.log(`  ${entry.item}: ${entry.ids.join(", ")}`);
  }
}

const STATUS_TAG = {
  passed: "PASS",
  skipped: "SKIP",
  failed: "FAIL",
};

function printRunOutput(data, flags) {
  if (flags.json) {
    console.log(JSON.stringify(data));
    return;
  }
  const { result } = data;
  const total = result.passed + result.failed + result.skipped;
  const extras = [
    result.failed ? `${result.failed} failed` : "",
    result.skipped ? `${result.skipped} skipped` : "",
  ]
    .filter(Boolean)
    .join(", ");
  console.log(
    `${result.item}: ${result.passed}/${total} passed${extras ? `, ${extras}` : ""}`
  );
  for (const row of result.results) {
    console.log(
      `  ${STATUS_TAG[row.status] ?? "FAIL"} ${row.id}: ${row.message}`
    );
  }
  if (result.failed > 0) {
    console.log(`snapshot (${data.snapshot.length}):`);
    for (const line of formatSnapshotLines(data.snapshot)) {
      console.log(`  ${line}`);
    }
  }
  if (flags.text && data.text) {
    console.log(`text: ${normalizeText(data.text)}`);
  }
}

async function cmdRun(rest, flags) {
  if (rest.length === 0) {
    throw new Error("Usage: run [path] <item[/behavior-id]> [--input k=v]");
  }
  const pathArg = rest.length >= 2 ? rest[0] : "/";
  const target = rest.length >= 2 ? rest[1] : rest[0];

  const [item, singleId] = target.split("/");
  const url = resolvePageUrl(flags.url, pathArg);
  const behaviorsUrl = detectBehaviorsBaseUrl(flags.behaviorsUrl);
  const spec = await fetchBehaviorSpec(item, behaviorsUrl);
  if (!spec) {
    throw new Error(
      `No published behaviors for "${item}" at ${behaviorsUrl}/r/behaviors/${item}.json`
    );
  }

  const inputsByBehavior = {};
  if (Object.keys(flags.inputs).length > 0) {
    const ids = singleId ? [singleId] : spec.behaviors.map((b) => b.id);
    for (const id of ids) {
      inputsByBehavior[id] = flags.inputs;
    }
  }

  const data = await withPage(url, flags.timeout, async (driver) => {
    await waitForBridge(driver, flags.timeout, url);
    return driver.evaluate(`(async () => {
      const api = window.__8bitcn.userBehaviors ?? window.__8bitcn.behaviors;
      const result = await api.run(${JSON.stringify(target)}, {
        spec: ${JSON.stringify(spec)},
        inputs: ${JSON.stringify(inputsByBehavior)},
      });
      const snapshot = window.__8bitcn.agent.snapshot();
      const text = ${flags.text ? '(document.querySelector("main") ?? document.body).innerText' : "undefined"};
      return { result, snapshot, text };
    })()`);
  });

  printRunOutput(data, flags);
  if (data.result.failed > 0) {
    process.exitCode = 1;
  }
}

function printActOutput(data, totalSteps, flags) {
  if (flags.json) {
    console.log(JSON.stringify(data));
    return;
  }
  const { act } = data;
  const ran = Array.isArray(act.steps) ? act.steps.length : totalSteps;
  if (act.ok) {
    console.log(`OK ${ran}/${totalSteps} steps`);
  } else {
    const errMsg =
      typeof act.error === "string"
        ? act.error
        : (act.error?.message ?? "act failed");
    console.log(`FAIL: ${errMsg}`);
  }
  console.log(`snapshot (${data.snapshot.length}):`);
  for (const line of formatSnapshotLines(data.snapshot)) {
    console.log(`  ${line}`);
  }
  if (flags.text && data.text) {
    console.log(`text: ${normalizeText(data.text)}`);
  }
}

async function cmdAct(rest, flags) {
  let pathArg = "/";
  let stepStrings = rest;
  if (
    rest[0] &&
    (rest[0].startsWith("/") ||
      rest[0].startsWith("http://") ||
      rest[0].startsWith("https://"))
  ) {
    pathArg = rest[0];
    stepStrings = rest.slice(1);
  }

  const steps = flags.stepsJson
    ? JSON.parse(flags.stepsJson)
    : stepStrings.map(parseStepString);

  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error(
      `Usage: act [path] '<action> "<ref>" [args...]' ... or --steps '<json>'`
    );
  }

  const url = resolvePageUrl(flags.url, pathArg);
  const data = await withPage(url, flags.timeout, async (driver) => {
    await waitForBridge(driver, flags.timeout, url);
    return driver.evaluate(`(async () => {
      const steps = ${JSON.stringify(steps)};
      const act = await window.__8bitcn.agent.act({ steps });
      await new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))
      );
      const snapshot = window.__8bitcn.agent.snapshot();
      const text = ${flags.text ? '(document.querySelector("main") ?? document.body).innerText' : "undefined"};
      return { act, snapshot, text };
    })()`);
  });

  printActOutput(data, steps.length, flags);
  if (!data.act.ok) {
    process.exitCode = 1;
  }
}

async function cmdQuery(rest, flags) {
  const pathArg = rest[0] ?? "/";
  const url = resolvePageUrl(flags.url, pathArg);
  const query = {};
  if (flags.within) {
    query.within = flags.within;
  }
  if (flags.filter) {
    query.text = flags.filter;
  }
  if (flags.kind) {
    query.kind = flags.kind;
  }
  if (flags.closed) {
    query.closed = true;
  }

  const result = await withPage(url, flags.timeout, async (driver) => {
    await waitForBridge(driver, flags.timeout, url);
    return driver.evaluate(
      `window.__8bitcn.agent.query(${JSON.stringify(query)})`
    );
  });

  if (flags.json) {
    console.log(JSON.stringify(result));
    return;
  }
  if (result && !Array.isArray(result) && result.error) {
    console.log(`FAIL: ${result.error}`);
    process.exitCode = 1;
    return;
  }
  const list = Array.isArray(result) ? result : [];
  console.log(`query (${list.length} match${list.length === 1 ? "" : "es"})`);
  for (const entry of list) {
    console.log(formatEntry(entry));
    if (Array.isArray(entry.items) && entry.items.length > 0) {
      const labels = entry.items.map((it) => it.label ?? it.value).join(", ");
      console.log(`  items: ${labels}`);
    }
    if (entry.note) {
      console.log(`  note: ${entry.note}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const { command, rest, flags } = parseArgs(process.argv.slice(2));
  if (!command) {
    printHelp();
    process.exit(1);
  }
  switch (command) {
    case "snapshot":
      await cmdSnapshot(rest, flags);
      break;
    case "list":
      await cmdList(rest, flags);
      break;
    case "run":
      await cmdRun(rest, flags);
      break;
    case "act":
      await cmdAct(rest, flags);
      break;
    case "query":
      await cmdQuery(rest, flags);
      break;
    default:
      throw new Error(`Unknown command "${command}". Run with --help.`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
