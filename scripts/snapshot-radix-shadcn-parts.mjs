#!/usr/bin/env node
// Snapshots the Radix-based shadcn parts (ui/dialog, ui/button, …) that the
// Radix UI versions of 8bitcn components wrap, into
// lib/radix-shadcn-parts.json.
//
// The registry serves these parts inside each `@8bitcn/radix/<name>` item, at
// components/ui/8bit/radix/<part>.tsx, as `registry:file`, so:
// - they are Radix whatever the project's shadcn style (shadcn's default
//   style, base-nova, would install Base UI parts for a plain "dialog"
//   dependency, and rewrites `asChild` to Base UI's `render` in every
//   registry:ui and registry:component file);
// - they never collide with the project's own components/ui/*.tsx.
//
// Run it again to pick up newer parts, or after a legacy file starts
// importing another @/components/ui/<part>:
//
//   node scripts/snapshot-radix-shadcn-parts.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STYLE = "new-york-v4";
const BASE_URL = `https://ui.shadcn.com/r/styles/${STYLE}`;
const LEGACY_PREFIX = "legacy-";
// "@/components/ui/dialog", or "../dialog" from a file installed in
// components/ui/8bit/.
const UI_IMPORT = /from\s+["'](?:@\/components\/ui|\.\.)\/([a-z0-9-]+)["']/g;
const PART_IMPORT = new RegExp(
  `["']@/registry/${STYLE}/([a-z]+)/([a-z0-9-]+)["']`,
  "g"
);

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
const outPath = join(root, "lib", "radix-shadcn-parts.json");

function fail(message) {
  console.error(`radix shadcn parts: ${message}`);
  process.exit(1);
}

/** The shadcn parts the Radix UI items' own files import. */
function importedParts() {
  const parts = new Set();
  for (const item of registry.items) {
    if (!item.name.startsWith(LEGACY_PREFIX)) {
      continue;
    }
    for (const file of item.files ?? []) {
      const source = readFileSync(join(root, file.path), "utf8");
      for (const match of source.matchAll(UI_IMPORT)) {
        parts.add(match[1]);
      }
    }
  }
  return parts;
}

async function fetchPart(name) {
  const response = await fetch(`${BASE_URL}/${name}.json`);
  if (!response.ok) {
    fail(`${BASE_URL}/${name}.json answered ${response.status}`);
  }
  const item = await response.json();
  if (item.files?.length !== 1 || item.files[0].type !== "registry:ui") {
    fail(`${name}: expected one registry:ui file`);
  }
  return item;
}

const parts = {};
const queue = [...importedParts()].sort();

while (queue.length > 0) {
  const name = queue.shift();
  if (parts[name]) {
    continue;
  }
  const item = await fetchPart(name);
  const content = item.files[0].content;
  const imports = [];
  for (const match of content.matchAll(PART_IMPORT)) {
    if (match[1] !== "ui") {
      fail(`${name} imports @/registry/${STYLE}/${match[1]}/${match[2]}`);
    }
    imports.push(match[2]);
  }
  for (const dependency of item.registryDependencies ?? []) {
    if (!imports.includes(dependency)) {
      imports.push(dependency);
    }
  }
  parts[name] = {
    dependencies: item.dependencies ?? [],
    imports: [...new Set(imports)].sort(),
    content,
  };
  queue.push(...imports.filter((part) => !parts[part]));
}

const sorted = Object.fromEntries(
  Object.keys(parts)
    .sort()
    .map((name) => [name, parts[name]])
);

writeFileSync(
  outPath,
  `${JSON.stringify(
    {
      style: STYLE,
      source: `${BASE_URL}/<part>.json`,
      importPrefix: `@/registry/${STYLE}/ui/`,
      parts: sorted,
    },
    null,
    2
  )}\n`
);
console.log(
  `radix shadcn parts: wrote ${Object.keys(sorted).length} parts to lib/radix-shadcn-parts.json`
);
