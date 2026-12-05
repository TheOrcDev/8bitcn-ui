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
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const registryPath = join(root, "registry.json");
const dir = join(root, "behaviors");
const SUFFIX = ".registry.json";
const LEGACY_DIR = "components/ui/8bit/legacy";
const TRAILING_PERIOD = /\.$/;
const KNOWN_KEYS = new Set([
  "$schema",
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
// Shared support files an 8bit file can import: the compat adapter and the
// custom primitives. An item ships every one its files import, transitively.
const SUPPORT_IMPORT =
  /from\s+["']@\/(components\/ui\/8bit\/(lib|primitives)\/[\w-]+)["']/g;
const SUPPORT_EXTENSIONS = [".ts", ".tsx"];
const SOURCE_FILE = /\.(?:tsx?|jsx?|mjs)$/;
const LAYER_DOCS =
  'Built on UI SDK. Put @import "@ui-sdk/core/layer.css"; on the first line of your global CSS, above @import "tailwindcss" (the shadcn CLI can\'t place it there for you).';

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
    fail(`${file}: no registry item named "${patch.item}"`);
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
  return SOURCE_FILE.test(path) && existsSync(full)
    ? readFileSync(full, "utf8")
    : "";
}

/** `components/ui/8bit/primitives/hud-bar` → its file entry, if it exists. */
function supportEntry(base, folder) {
  const path = SUPPORT_EXTENSIONS.map((ext) => base + ext).find((candidate) =>
    existsSync(join(root, candidate))
  );
  if (!path) {
    return;
  }
  const type = folder === "lib" ? "registry:lib" : "registry:component";
  return { path, type, target: path };
}

/** Adds the support files the item's files import, following their imports. */
function addSupportFiles(item) {
  const queue = item.files.map((entry) => entry.path);
  // for...of also visits paths pushed while it runs.
  for (const path of queue) {
    for (const match of readSource(path).matchAll(SUPPORT_IMPORT)) {
      const entry = supportEntry(match[1], match[2]);
      if (entry && !item.files.some((file) => file.path === entry.path)) {
        item.files = [...item.files, entry];
        queue.push(entry.path);
      }
    }
  }
}

function syncUiSdk(item) {
  addSupportFiles(item);
  const sources = item.files.map((entry) => readSource(entry.path));
  if (sources.some((source) => UI_SDK_IMPORT.test(source))) {
    item.dependencies = addDeps(item.dependencies, uiSdkDeps);
    item.docs ??= LAYER_DOCS;
  }
}

for (const item of registry.items) {
  syncUiSdk(item);
}

if (check) {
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
