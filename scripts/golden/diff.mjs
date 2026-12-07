#!/usr/bin/env node
// Compares two golden snapshots (scripts/golden/snapshot.mjs) and prints a
// short per-file summary. Exits 1 on any difference, 0 when identical.
//
//   pnpm golden:diff <a> <b>             names under $GOLDEN_DIR, or paths
//   pnpm golden:diff <a> <b> --names     changed paths only
//   pnpm golden:diff <a> <b> --lines 40  more diff lines per file (default 6)
//   pnpm golden:diff <a> <b> --files 200 more files listed (default 40)
//
// Registry item JSON is compared field by field, and each `files[].content`
// as its own text, so a one-line change in a component shows as that line.
// Other JSON is compared pretty-printed. Equality is always on raw bytes.
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

import {
  argValue,
  META_FILE,
  positionals,
  SERVER_LOG,
  snapshotPath,
} from "./shared.mjs";

const argv = process.argv.slice(2);
const [nameA, nameB] = positionals(argv, new Set(["--lines", "--files"]));
const namesOnly = argv.includes("--names");
const maxLines = Number(argValue(argv, "--lines") ?? 6);
const maxFiles = Number(argValue(argv, "--files") ?? 40);
const MAX_WIDTH = 160;
const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

if (!(nameA && nameB)) {
  console.error("usage: golden:diff <a> <b> [--names] [--lines n] [--files n]");
  process.exit(2);
}

const dirA = snapshotPath(nameA);
const dirB = snapshotPath(nameB);
for (const dir of [dirA, dirB]) {
  if (!existsSync(join(dir, META_FILE))) {
    console.error(`not a golden snapshot: ${dir}`);
    process.exit(2);
  }
}

function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .filter((path) => path !== META_FILE && path !== SERVER_LOG);
}

// --- Line diff ---------------------------------------------------------------

const scratch = mkdtempSync(join(tmpdir(), "golden-diff-"));
process.on("exit", () => rmSync(scratch, { recursive: true, force: true }));

/** `{ added, removed, lines }` for two texts, from `git diff --no-index`. */
function lineDiff(a, b) {
  const fileA = join(scratch, "a");
  const fileB = join(scratch, "b");
  writeFileSync(fileA, a);
  writeFileSync(fileB, b);
  const { stdout } = spawnSync(
    "git",
    ["diff", "--no-index", "--no-color", "-U0", "--", fileA, fileB],
    { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }
  );
  let added = 0;
  let removed = 0;
  const lines = [];
  for (const line of stdout.split("\n")) {
    const hunk = HUNK_HEADER.exec(line);
    if (hunk) {
      lines.push(`@@ ${hunk[1]}`);
    } else if (line.startsWith("+") && !line.startsWith("+++")) {
      added += 1;
      lines.push(line);
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      removed += 1;
      lines.push(line);
    }
  }
  return { added, removed, lines };
}

// --- Per-file comparison -----------------------------------------------------

function parseJson(buf) {
  try {
    return JSON.parse(buf.toString());
  } catch {
    return;
  }
}

const isRegistryItem = (value) =>
  Array.isArray(value?.files) &&
  value.files.every((file) => typeof file?.content === "string");

/** Sections that differ: `[{ label, a, b }]` texts to line-diff. */
function sections(path, bufA, bufB) {
  if (!path.endsWith(".json")) {
    return [{ label: "", a: bufA.toString(), b: bufB.toString() }];
  }
  const jsonA = parseJson(bufA);
  const jsonB = parseJson(bufB);
  if (!(isRegistryItem(jsonA) && isRegistryItem(jsonB))) {
    return [
      {
        label: "",
        a: `${JSON.stringify(jsonA ?? bufA.toString(), null, 2)}\n`,
        b: `${JSON.stringify(jsonB ?? bufB.toString(), null, 2)}\n`,
      },
    ];
  }
  const out = [];
  const contentsA = new Map(jsonA.files.map((f) => [f.path, f.content]));
  const contentsB = new Map(jsonB.files.map((f) => [f.path, f.content]));
  const strip = (item) => ({
    ...item,
    files: item.files.map(({ content, ...rest }) => rest),
  });
  out.push({
    label: "metadata",
    a: `${JSON.stringify(strip(jsonA), null, 2)}\n`,
    b: `${JSON.stringify(strip(jsonB), null, 2)}\n`,
  });
  for (const file of new Set([...contentsA.keys(), ...contentsB.keys()])) {
    out.push({
      label: `files[${file}]`,
      a: contentsA.get(file) ?? "",
      b: contentsB.get(file) ?? "",
    });
  }
  return out;
}

const clip = (line) =>
  line.length > MAX_WIDTH ? `${line.slice(0, MAX_WIDTH)}…` : line;

/** Summary lines for one changed file. */
function describe(path, bufA, bufB) {
  const changed = sections(path, bufA, bufB).filter(
    (section) => section.a !== section.b
  );
  if (changed.length === 0) {
    return [`M ${path} (bytes only: whitespace or encoding)`];
  }
  const out = [];
  for (const section of changed) {
    const { added, removed, lines } = lineDiff(section.a, section.b);
    const where = section.label ? ` ${section.label}` : "";
    out.push(`M ${path}${where} +${added} -${removed}`);
    if (!namesOnly) {
      const shown = lines.slice(0, maxLines).map((line) => `    ${clip(line)}`);
      if (lines.length > maxLines) {
        shown.push(`    … ${lines.length - maxLines} more lines`);
      }
      out.push(...shown);
    }
  }
  return out;
}

// --- Main --------------------------------------------------------------------

const filesA = new Set(listFiles(dirA));
const filesB = new Set(listFiles(dirB));
const all = [...new Set([...filesA, ...filesB])].sort();
const report = [];
const byGroup = {};
let changedCount = 0;
let addedCount = 0;
let removedCount = 0;

for (const path of all) {
  let entry;
  if (!filesA.has(path)) {
    addedCount += 1;
    entry = [`A ${path}`];
  } else if (filesB.has(path)) {
    const bufA = readFileSync(join(dirA, path));
    const bufB = readFileSync(join(dirB, path));
    if (bufA.equals(bufB)) {
      continue;
    }
    changedCount += 1;
    entry = report.length < maxFiles ? describe(path, bufA, bufB) : [];
  } else {
    removedCount += 1;
    entry = [`D ${path}`];
  }
  const group = path.split("/")[0];
  byGroup[group] = (byGroup[group] ?? 0) + 1;
  if (report.length < maxFiles) {
    report.push(entry);
  }
}

const total = changedCount + addedCount + removedCount;
console.log(
  `golden diff ${nameA} → ${nameB}: ${all.length} files, ${changedCount} changed, ${addedCount} added, ${removedCount} removed`
);
if (total === 0) {
  process.exit(0);
}
console.log(
  `by group: ${Object.entries(byGroup)
    .map(([group, n]) => `${group} ${n}`)
    .join(", ")}`
);
for (const entry of report) {
  console.log(entry.join("\n"));
}
if (total > report.length) {
  console.log(
    `… ${total - report.length} more files (--files ${total} to list all)`
  );
}
process.exit(1);
