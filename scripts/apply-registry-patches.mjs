#!/usr/bin/env node
// Applies behaviors/<name>.registry.json patches to registry.json.
//
// Workers never edit registry.json. They describe their item's change in a
// patch file; the integrator runs this script once per batch and commits the
// result. Patches are idempotent: applying one twice changes nothing.
//
//   node scripts/apply-registry-patches.mjs            apply every patch
//   node scripts/apply-registry-patches.mjs dialog     apply some patches
//   node scripts/apply-registry-patches.mjs --check    exit 1 if registry.json is out of date
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import {
  componentPath,
  docsFor,
  GUIDE_ITEM,
  GUIDE_PATH,
  GUIDE_TARGET,
  loadUsage,
  syncHeaders,
  USAGE_PATH,
  withoutHeader,
} from "./agent-usage.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = join(root, "registry.json");
const dir = join(root, "behaviors");
const SUFFIX = ".registry.json";
const LEGACY_DIR = "components/ui/8bit/legacy";
const TRAILING_PERIOD = /\.$/;
const KNOWN_KEYS = new Set([
  "$schema",
  "create",
  "item",
  "set",
  "addDependencies",
  "removeDependencies",
  "addDevDependencies",
  "addRegistryDependencies",
  "removeRegistryDependencies",
  "addFiles",
  "removeFiles",
  "legacy",
]);

const UI_SDK_IMPORT = /from\s+["']@ui-sdk\/(?:react|core)[/"']/;
// The 8bit files an item's files import: other 8bit components, the compat
// adapter, the custom primitives and stylesheets (styles/retro.css), by "@/"
// alias or relative path, including side-effect imports. An item ships every
// one of them, transitively, so an install never has a missing import
// (victory-screen ships item.tsx, which imports ./separator).
const IMPORT_SPEC = /(?:from\s+|import\s+)["']([^"']+)["']/g;
const SUPPORT_PATH = /^components\/ui\/8bit\/(?:(lib|primitives)\/)?[\w-]+$/;
const SUPPORT_STYLESHEET = /^components\/ui\/8bit\/(?:[\w-]+\/)*[\w-]+\.css$/;
// Packages every React project already has; every other package a shipped
// file imports goes into the item's dependencies.
const PROVIDED_PACKAGES = new Set(["react", "react-dom", "next"]);
const LOCAL_SPEC = /^(?:\.|\/|@\/|~\/|node:|#)/;
const ALIAS = "@/";
const SUPPORT_EXTENSIONS = [".ts", ".tsx"];
const SOURCE_FILE = /\.(?:tsx?|jsx?|mjs)$/;
// The ui-sdk cascade layer, set up by the install itself. The shadcn CLI puts
// `"@layer ui-sdk": {}` as `@layer ui-sdk;` on the first line of the global
// CSS, which declares the layer before Tailwind's (so every class wins over
// UI SDK's base rules), and adds the `@import` after the file's other
// imports. Both are skipped when already there, and the CLI merges the keys
// of every item it installs, so they land once.
const UI_SDK_LAYER_CSS = {
  "@layer ui-sdk": {},
  '@import "@ui-sdk/core/layer.css"': {},
};
const UI_SDK_LAYER_KEYS = Object.keys(UI_SDK_LAYER_CSS);
// The install notes items carried before the `css` field above set the layer
// up, printed once per item: dropped from any item's docs. The Radix UI
// version is named once, in the agent guide, instead.
const OLD_DOCS = [
  /Built on UI SDK\. Put @import "@ui-sdk\/core\/layer\.css"; on the first line of your global CSS, above @import "tailwindcss" \(the shadcn CLI can't place it there for you\)\.\s*/,
  /The [\w-]+ version stays available as @8bitcn\/legacy-[\w-]+ for one release cycle\.\s*/,
];
// retro.css stopped loading the pixel font itself (perf lane A): every item
// that ships it says so once.
const RETRO_CSS_PATH = "components/ui/8bit/styles/retro.css";
const FONT_DOCS =
  'retro.css no longer loads the "Press Start 2P" font: load it in your app (next/font/google with variable "--font-press-start-2p", or a Google Fonts <link>).';

const args = process.argv.slice(2);
const check = args.includes("--check");
const only = args.filter((arg) => !arg.startsWith("--"));

const original = readFileSync(registryPath, "utf8");
const registry = JSON.parse(original);

function fail(message) {
  console.error(`registry patches: ${message}`);
  process.exit(1);
}

/** Dependency name without its version: "@ui-sdk/react@1.0.0" → "@ui-sdk/react". */
function depName(spec) {
  const at = spec.lastIndexOf("@");
  return at > 0 ? spec.slice(0, at) : spec;
}

function addDeps(list = [], additions = []) {
  const next = [...list];
  for (const spec of additions) {
    const index = next.findIndex((entry) => depName(entry) === depName(spec));
    if (index === -1) {
      next.push(spec);
    } else {
      next[index] = spec;
    }
  }
  return next;
}

function removeDeps(list = [], removals = []) {
  return list.filter(
    (entry) => !removals.some((name) => depName(entry) === depName(name))
  );
}

function addUnique(list = [], additions = []) {
  return [...list, ...additions.filter((entry) => !list.includes(entry))];
}

function legacyCopy(item) {
  const name = `legacy-${item.name}`;
  return {
    ...item,
    name,
    title: `${item.title} (legacy Radix)`,
    description: `${item.description.replace(TRAILING_PERIOD, "")}. Radix-based version kept for one release cycle; prefer @8bitcn/${item.name}.`,
    files: item.files.map((file) => {
      const own = file.path === `components/ui/8bit/${item.name}.tsx`;
      return own ? { ...file, path: `${LEGACY_DIR}/${item.name}.tsx` } : file;
    }),
  };
}

function checkKeys(patch, file) {
  for (const key of Object.keys(patch)) {
    if (!KNOWN_KEYS.has(key)) {
      fail(`${file}: unknown key "${key}"`);
    }
  }
}

function addLegacyItem(before, file) {
  if (registry.items.some((item) => item.name === `legacy-${before.name}`)) {
    return;
  }
  const legacySource = join(root, LEGACY_DIR, `${before.name}.tsx`);
  if (!existsSync(legacySource)) {
    fail(
      `${file}: "legacy": true needs the Radix source copied to ${LEGACY_DIR}/${before.name}.tsx`
    );
  }
  registry.items.push(legacyCopy(before));
}

function patchDependencies(item, patch) {
  if (patch.addDependencies || patch.removeDependencies) {
    item.dependencies = addDeps(
      removeDeps(item.dependencies, patch.removeDependencies),
      patch.addDependencies
    );
  }
  if (patch.addDevDependencies) {
    item.devDependencies = addDeps(
      item.devDependencies,
      patch.addDevDependencies
    );
  }
  if (patch.addRegistryDependencies || patch.removeRegistryDependencies) {
    const removed = patch.removeRegistryDependencies ?? [];
    item.registryDependencies = addUnique(
      (item.registryDependencies ?? []).filter((dep) => !removed.includes(dep)),
      patch.addRegistryDependencies
    );
  }
  for (const key of ["dependencies", "devDependencies"]) {
    if (Array.isArray(item[key]) && item[key].length === 0) {
      delete item[key];
    }
  }
}

function patchFiles(item, patch) {
  if (!(patch.addFiles || patch.removeFiles)) {
    return;
  }
  const removed = new Set(patch.removeFiles ?? []);
  const files = item.files.filter((entry) => !removed.has(entry.path));
  for (const entry of patch.addFiles ?? []) {
    if (!files.some((existing) => existing.path === entry.path)) {
      files.push(entry);
    }
  }
  item.files = files;
}

function applyPatch(patch, file) {
  checkKeys(patch, file);
  const index = registry.items.findIndex((item) => item.name === patch.item);
  if (index === -1) {
    if (!patch.create) {
      fail(`${file}: no registry item named "${patch.item}"`);
    }
    const item = { name: patch.item, files: [], ...(patch.set ?? {}) };
    patchDependencies(item, patch);
    patchFiles(item, patch);
    registry.items.push(item);
    return;
  }
  const before = registry.items[index];
  if (patch.legacy) {
    addLegacyItem(before, file);
  }
  const item = { ...before, ...(patch.set ?? {}) };
  patchDependencies(item, patch);
  patchFiles(item, patch);
  registry.items[index] = item;
}

const patchPaths = existsSync(dir)
  ? readdirSync(dir)
      .filter((file) => file.endsWith(SUFFIX))
      .filter(
        (file) =>
          only.length === 0 || only.includes(file.slice(0, -SUFFIX.length))
      )
      // legacy-<name> items exist only after <name>'s patch creates them, so
      // patches for legacy items run last ("legacy-mana-bar" sorts before
      // "mana-bar").
      .sort(
        (a, b) =>
          Number(a.startsWith("legacy-")) - Number(b.startsWith("legacy-")) ||
          a.localeCompare(b)
      )
  : [];

for (const file of patchPaths) {
  const patch = JSON.parse(readFileSync(join(dir, file), "utf8"));
  if (patch.item !== file.slice(0, -SUFFIX.length)) {
    fail(`${file}: "item" must be "${file.slice(0, -SUFFIX.length)}"`);
  }
  applyPatch(patch, file);
}

// Any item that ships a file built on UI SDK needs the packages and the
// compat adapter, even when the item itself isn't rebased yet: date-picker,
// combo-box, profile-card and others ship a copy of 8bit/button.tsx.
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const uiSdkDeps = ["@ui-sdk/react", "@ui-sdk/core"].map(
  (name) => `${name}@${pkg.dependencies[name]}`
);

function readSource(path) {
  const full = join(root, path);
  // The usage header's example imports aren't the file's imports.
  return SOURCE_FILE.test(path) && existsSync(full)
    ? withoutHeader(readFileSync(full, "utf8"))
    : "";
}

/**
 * The 8bit file an import in `from` (an installed path) points at, as a
 * file entry: `./separator` in components/ui/8bit/item.tsx →
 * components/ui/8bit/separator.tsx. Anything else (packages, styles, blocks,
 * app code) → undefined.
 */
function supportEntry(spec, from) {
  let base;
  if (spec.startsWith(ALIAS)) {
    base = spec.slice(ALIAS.length);
  } else if (spec.startsWith(".")) {
    base = posix.join(posix.dirname(from), spec);
  }
  if (base && SUPPORT_STYLESHEET.test(base)) {
    return existsSync(join(root, base))
      ? { path: base, type: "registry:component", target: base }
      : undefined;
  }
  const match = base?.match(SUPPORT_PATH);
  if (!match) {
    return;
  }
  const path = SUPPORT_EXTENSIONS.map((ext) => base + ext).find((candidate) =>
    existsSync(join(root, candidate))
  );
  if (!path) {
    return;
  }
  const type = match[1] === "lib" ? "registry:lib" : "registry:component";
  return { path, type, target: path };
}

/** Whether the item already installs a file at `path` (legacy items ship
 * legacy/progress.tsx with target components/ui/8bit/progress.tsx). */
function ships(item, path) {
  return item.files.some(
    (file) => file.path === path || (file.target ?? file.path) === path
  );
}

const LEGACY_PREFIX = "legacy-";
const COMPONENT_FILE = /^components\/ui\/8bit\/([\w-]+)\.tsx$/;
const SUPPORT_DIR = /^components\/ui\/8bit\/(?:lib|primitives)\//;
const UI_SDK_PACKAGES = ["@ui-sdk/react", "@ui-sdk/core"];

function isUiSdk(spec) {
  return UI_SDK_PACKAGES.includes(depName(spec));
}

/**
 * In a legacy item, an 8bit component file becomes its Radix copy in
 * legacy/ (installed at the same path) when one exists, and the item takes
 * that copy's dependencies from its legacy-<name> item: legacy-button-group
 * ships legacy/button.tsx, not the UI SDK button.
 */
function legacySwap(item, entry) {
  const name = item.name.startsWith(LEGACY_PREFIX)
    ? entry.path.match(COMPONENT_FILE)?.[1]
    : undefined;
  const legacyPath = name && `${LEGACY_DIR}/${name}.tsx`;
  if (!(legacyPath && existsSync(join(root, legacyPath)))) {
    return entry;
  }
  const source = registry.items.find(
    (other) => other.name === `${LEGACY_PREFIX}${name}`
  );
  const deps = (source?.dependencies ?? []).filter((spec) => !isUiSdk(spec));
  if (deps.length > 0) {
    item.dependencies = addDeps(item.dependencies, deps);
  }
  if (source?.registryDependencies?.length) {
    item.registryDependencies = addUnique(
      item.registryDependencies,
      source.registryDependencies
    );
  }
  return { ...entry, path: legacyPath, target: entry.target ?? entry.path };
}

function importsOf(file) {
  return Array.from(readSource(file.path).matchAll(IMPORT_SPEC), (match) =>
    supportEntry(match[1], file.target ?? file.path)
  ).filter(Boolean);
}

/** Adds the 8bit files the item's files import, following their imports. */
function addSupportFiles(item) {
  item.files = item.files.map((file) => legacySwap(item, file));
  const queue = [...item.files];
  // for...of also visits entries pushed while it runs.
  for (const file of queue) {
    for (const found of importsOf(file)) {
      const entry = legacySwap(item, found);
      if (!ships(item, entry.target)) {
        item.files = [...item.files, entry];
        queue.push(entry);
      }
    }
  }
  if (item.name.startsWith(LEGACY_PREFIX)) {
    // Drop lib/ and primitives/ files no shipped file imports any more
    // (compat.ts, once the UI SDK button became legacy/button.tsx).
    const used = new Set(
      item.files.flatMap((file) => importsOf(file).map((entry) => entry.path))
    );
    item.files = item.files.filter(
      (file) =>
        !SUPPORT_DIR.test(file.target ?? file.path) ||
        used.has(file.target ?? file.path)
    );
  }
}

/** The npm package an import names: "@tabler/icons-react/x" → "@tabler/icons-react". */
function packageOf(spec) {
  const segments = spec.split("/");
  return spec.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
}

/**
 * Adds every package a shipped file imports that the item doesn't list yet
 * (faq1 ships accordion.tsx, which imports lucide-react). Versions already
 * listed stay as they are.
 */
function addImportedPackages(item, sources) {
  const listed = new Set((item.dependencies ?? []).map(depName));
  const missing = new Set();
  for (const source of sources) {
    for (const [, spec] of source.matchAll(IMPORT_SPEC)) {
      const name = LOCAL_SPEC.test(spec) ? null : packageOf(spec);
      if (name && !PROVIDED_PACKAGES.has(name) && !listed.has(name)) {
        missing.add(name);
      }
    }
  }
  if (missing.size > 0) {
    item.dependencies = addDeps(item.dependencies, [...missing].sort());
  }
}

function dropOldDocs(item) {
  if (!item.docs) {
    return;
  }
  const docs = OLD_DOCS.reduce((text, old) => text.replace(old, ""), item.docs);
  item.docs = docs.trim() || undefined;
}

function syncUiSdk(item) {
  dropOldDocs(item);
  addSupportFiles(item);
  const sources = item.files.map((entry) => readSource(entry.path));
  if (sources.some((source) => UI_SDK_IMPORT.test(source))) {
    item.dependencies = addDeps(item.dependencies, uiSdkDeps);
    item.css = { ...UI_SDK_LAYER_CSS, ...item.css };
  } else {
    // A legacy item that swapped its UI SDK files for Radix ones.
    if (item.css) {
      // A new object: a legacy copy can share `css` with its UI SDK item.
      const css = Object.fromEntries(
        Object.entries(item.css).filter(
          ([key]) => !UI_SDK_LAYER_KEYS.includes(key)
        )
      );
      item.css = Object.keys(css).length > 0 ? css : undefined;
    }
    if (item.dependencies?.some(isUiSdk)) {
      item.dependencies = removeDeps(item.dependencies, UI_SDK_PACKAGES);
    }
  }
  if (ships(item, RETRO_CSS_PATH) && !item.docs?.includes(FONT_DOCS)) {
    item.docs = item.docs ? `${item.docs} ${FONT_DOCS}` : FONT_DOCS;
  }
  addImportedPackages(item, sources);
}

for (const item of registry.items) {
  syncUiSdk(item);
}

// Agent usage notes (scripts/agent-usage.mjs): the header of each listed
// component file, its item's `docs`, and the guide file shipped with every
// item that installs one of those files.
const usage = loadUsage(root);
const staleHeaders = syncHeaders(root, usage, { check });
const headered = new Set(Object.keys(usage).map(componentPath));
const guideFile = {
  path: GUIDE_PATH,
  type: "registry:file",
  target: GUIDE_TARGET,
};

function syncAgentUsage(item) {
  const files = item.files.filter((file) => file.path !== GUIDE_PATH);
  // A legacy item's Radix copy (legacy/x.tsx installed as x.tsx) has no header.
  if (files.some((file) => headered.has(file.path))) {
    files.push(guideFile);
  }
  item.files = files;
  const entry = usage[item.name];
  if (entry && files.some((file) => file.path === componentPath(item.name))) {
    item.docs = docsFor(item.name, entry);
  }
}

for (const item of registry.items) {
  syncAgentUsage(item);
}

// `@8bitcn/agent-guide` installs the guide alone (every item above ships it
// too), for a project that wants it before or without a component.
const guideItem = {
  name: GUIDE_ITEM,
  type: "registry:item",
  title: "8bitcn guide for coding agents",
  description:
    "Notes for coding agents on using 8bitcn components: imports, the shadcn/Radix-style props, labels and testing. Installs components/ui/8bit/AGENTS.md.",
  files: [guideFile],
  docs: `8bitcn notes for coding agents: ${GUIDE_TARGET}`,
};
const guideIndex = registry.items.findIndex((item) => item.name === GUIDE_ITEM);
if (guideIndex === -1) {
  registry.items.push(guideItem);
} else {
  registry.items[guideIndex] = guideItem;
}

if (check) {
  if (staleHeaders.length > 0) {
    fail(
      `usage headers are out of date with ${USAGE_PATH}: ${staleHeaders.join(", ")}. Run node scripts/apply-registry-patches.mjs`
    );
  }
  if (JSON.stringify(registry) !== JSON.stringify(JSON.parse(original))) {
    fail(
      "registry.json is out of date with behaviors/*.registry.json. Run node scripts/apply-registry-patches.mjs"
    );
  }
  console.log(
    `registry patches: ${patchPaths.length} patch(es) already applied`
  );
} else {
  writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
  // Keep the repo's Biome formatting (short arrays stay on one line).
  execFileSync(
    join(root, "node_modules/.bin/biome"),
    ["format", "--write", registryPath],
    {
      stdio: "ignore",
    }
  );
  console.log(`registry patches: applied ${patchPaths.length} patch(es)`);
}
