#!/usr/bin/env node
// Coverage gate: every registry item needs behaviors/<name>.behaviors.ts,
// unless behaviors/coverage-allowlist.json lists it. The allowlist may only
// shrink: an item that has a behaviors file must be taken off it.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const registry = JSON.parse(readFileSync(join(root, "registry.json"), "utf8"));
const allowlist = JSON.parse(
  readFileSync(join(root, "behaviors/coverage-allowlist.json"), "utf8")
);

const allowed = new Map(allowlist.items.map((entry) => [entry.name, entry]));
const names = registry.items
  .map((item) => item.name)
  .filter((name) => !name.startsWith("legacy-"));
const known = new Set(names);

const missing = [];
const stale = [];
const unknown = [];
let covered = 0;

for (const name of names) {
  const has = existsSync(join(root, "behaviors", `${name}.behaviors.ts`));
  if (has) {
    covered++;
    if (allowed.has(name)) {
      stale.push(name);
    }
  } else if (!allowed.has(name)) {
    missing.push(name);
  }
}

for (const name of allowed.keys()) {
  if (!known.has(name)) {
    unknown.push(name);
  }
}

const total = names.length;
console.log(
  `behaviors coverage: ${covered}/${total} registry items have behaviors (${allowed.size} allowlisted)`
);

let failed = false;
if (missing.length > 0) {
  failed = true;
  console.error(
    `\nMissing behaviors/<name>.behaviors.ts (add one, or allowlist with a reason):\n  ${missing.join("\n  ")}`
  );
}
if (stale.length > 0) {
  failed = true;
  console.error(
    `\nRemove from behaviors/coverage-allowlist.json (they have behaviors now):\n  ${stale.join("\n  ")}`
  );
}
if (unknown.length > 0) {
  failed = true;
  console.error(
    `\nAllowlisted names that are not in registry.json:\n  ${unknown.join("\n  ")}`
  );
}

process.exit(failed ? 1 : 0);
