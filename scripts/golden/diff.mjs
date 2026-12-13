#!/usr/bin/env node
// Compares two golden snapshots (scripts/golden/snapshot.mjs) and prints a
// short per-file summary.
//
//   pnpm golden:diff <a> <b>               names under $GOLDEN_DIR, or paths
//   pnpm golden:diff <a> <b> --names       changed paths only
//   pnpm golden:diff <a> <b> --lines 40    more diff lines per file (default 6)
//   pnpm golden:diff <a> <b> --files 200   more files listed (default 40)
//   pnpm golden:diff <a> <b> --allow golden-diffs.md
//                                          differences listed there, with a
//                                          reason, don't fail the diff
//   pnpm golden:diff <a> <b> --images <dir>   where pixel-diff PNGs go
//
// ./golden-diffs.md is used when it exists and --allow isn't given
// (--no-allow turns that off). Rules name the kinds they allow (A, M, D);
// see scripts/golden/allow.mjs for the format.
//
// Only the parts both snapshots captured are compared. Screenshots (screens/,
// themes/) compare only between snapshots taken on the same machine.
// Registry item JSON is compared per `files[].content`, other JSON
// pretty-printed, PNGs pixel by pixel. Equality is always on raw bytes.
//
// Exit codes: 0 no differences (or every one allowed), 1 differences,
// 2 bad usage or a snapshot that can't be trusted (errors, other guard).
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";

import { allowedBy, loadAllowList } from "./allow.mjs";
import { comparePng } from "./png.mjs";
import {
  argValue,
  INSTALL_LOG,
  META_FILE,
  partOf,
  positionals,
  SERVER_LOG,
  snapshotPath,
} from "./shared.mjs";

const argv = process.argv.slice(2);
const [nameA, nameB] = positionals(
  argv,
  new Set(["--lines", "--files", "--allow", "--images"])
);
const namesOnly = argv.includes("--names");
const maxLines = Number(argValue(argv, "--lines") ?? 6);
const maxFiles = Number(argValue(argv, "--files") ?? 40);
const MAX_WIDTH = 160;
const HUNK_HEADER = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/;
const IGNORED = new Set([META_FILE, SERVER_LOG, INSTALL_LOG]);
const HOST_BOUND = new Set(["screens"]);

function fail(message) {
  console.error(message);
  process.exit(2);
}

if (!(nameA && nameB)) {
  fail(
    "usage: golden:diff <a> <b> [--names] [--lines n] [--files n] [--allow file] [--images dir]"
  );
}

const dirA = snapshotPath(nameA);
const dirB = snapshotPath(nameB);

function readMeta(dir) {
  const file = join(dir, META_FILE);
  if (!existsSync(file)) {
    fail(`not a golden snapshot: ${dir}`);
  }
  const meta = JSON.parse(readFileSync(file, "utf8"));
  if (meta.errors?.length > 0) {
    fail(
      `${dir} recorded ${meta.errors.length} error(s), so it can't prove anything:\n  ${meta.errors.slice(0, 5).join("\n  ")}`
    );
  }
  return { guard: 1, parts: ["core"], ...meta };
}

const metaA = readMeta(dirA);
const metaB = readMeta(dirB);
if (metaA.guard !== metaB.guard) {
  fail(
    `guard versions differ (${metaA.guard} vs ${metaB.guard}): snapshot both sides with the same scripts/golden`
  );
}

const notes = [];
const shared = new Set(
  metaA.parts.filter((part) => metaB.parts.includes(part))
);
for (const [meta, other, name] of [
  [metaA, metaB, nameA],
  [metaB, metaA, nameB],
]) {
  const only = meta.parts.filter((part) => !other.parts.includes(part));
  if (only.length > 0) {
    notes.push(`not compared, only in ${name}: ${only.join(", ")}`);
  }
}
for (const part of HOST_BOUND) {
  if (shared.has(part) && metaA.host !== metaB.host) {
    fail(
      `${part} were taken on different machines (${metaA.host}, ${metaB.host}); screenshots only compare on one machine`
    );
  }
}

const allowIndex = argv.indexOf("--allow");
if (
  allowIndex !== -1 &&
  (argv[allowIndex + 1] === undefined ||
    argv[allowIndex + 1].trim() === "" ||
    argv[allowIndex + 1].startsWith("--"))
) {
  fail("--allow needs a file");
}
const allowFile =
  argValue(argv, "--allow") ??
  (argv.includes("--no-allow") || !existsSync("golden-diffs.md")
    ? null
    : "golden-diffs.md");
const allow = allowFile
  ? loadAllowList(allowFile)
  : { entries: [], problems: [] };
if (allow.problems.length > 0) {
  fail(`allow-list problems:\n  ${allow.problems.join("\n  ")}`);
}
const imagesDir = resolve(
  argValue(argv, "--images") ??
    join(tmpdir(), "golden-diffs", `${basename(dirA)}--${basename(dirB)}`)
);

function listFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .filter((path) => !IGNORED.has(path) && shared.has(partOf(path)));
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

/** Summary for a PNG, or null when the pixels are identical. */
function describeImage(path, bufA, bufB) {
  let result;
  try {
    result = comparePng(bufA, bufB);
  } catch (error) {
    return [`M ${path} (bytes differ; ${error.message})`];
  }
  if (result.differing === null) {
    return [`M ${path} size ${result.sizeA} → ${result.sizeB}`];
  }
  if (result.differing === 0) {
    return null;
  }
  const out = join(imagesDir, path);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, result.image);
  const { x0, y0, x1, y1 } = result.box;
  const share = ((100 * result.differing) / result.total).toFixed(2);
  return [
    `M ${path} ${result.differing} px (${share}%) in ${x1 - x0 + 1}x${y1 - y0 + 1} at ${x0},${y0}`,
    ...(namesOnly ? [] : [`    diff image: ${out}`]),
  ];
}

/** Summary lines for one changed file, or null when it's equal after all. */
function describe(path, bufA, bufB) {
  if (path.endsWith(".png")) {
    return describeImage(path, bufA, bufB);
  }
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
const unexplained = [];
const byGroup = {};
const kindCounts = () => ({ A: 0, M: 0, D: 0 });
const unexplainedKinds = kindCounts();
const allowedKinds = kindCounts();
const kinds = (counts) => `A ${counts.A}, M ${counts.M}, D ${counts.D}`;
let allowedCount = 0;
let registryChanged = false;

for (const path of all) {
  let entry;
  let kind = "M";
  if (!filesA.has(path)) {
    kind = "A";
    entry = () => [`A ${path}`];
  } else if (filesB.has(path)) {
    const bufA = readFileSync(join(dirA, path));
    const bufB = readFileSync(join(dirB, path));
    if (bufA.equals(bufB)) {
      continue;
    }
    // Images can differ in bytes but not in pixels.
    const summary = describe(path, bufA, bufB);
    if (summary === null) {
      continue;
    }
    entry = () => summary;
  } else {
    kind = "D";
    entry = () => [`D ${path}`];
  }
  if (path.startsWith("r/")) {
    registryChanged = true;
  }
  if (allowedBy(allow.entries, path, kind)) {
    allowedKinds[kind] += 1;
    allowedCount += 1;
    continue;
  }
  unexplainedKinds[kind] += 1;
  const group = path.split("/")[0];
  byGroup[group] = (byGroup[group] ?? 0) + 1;
  unexplained.push(entry);
}

console.log(
  `golden diff ${nameA} → ${nameB} [${[...shared].join(", ")}]: ${all.length} files, ${unexplained.length} unexplained (${kinds(unexplainedKinds)}), ${allowedCount} allowed (${kinds(allowedKinds)})`
);
for (const note of notes) {
  console.log(note);
}
if (allowFile) {
  for (const entry of allow.entries) {
    const total = entry.used.A + entry.used.M + entry.used.D;
    const state = total === 0 ? "unused" : kinds(entry.used);
    console.log(
      `allowed ${[...entry.kinds].join("")} \`${entry.glob}\` (${state}): ${entry.reason}`
    );
  }
}
if (
  registryChanged &&
  !(metaA.parts.includes("install") && metaB.parts.includes("install"))
) {
  console.log(
    "registry output differs: snapshot both sides with --install (or --base <a>) to run the install smoke test"
  );
}
if (unexplained.length === 0) {
  process.exit(0);
}
console.log(
  `by group: ${Object.entries(byGroup)
    .map(([group, n]) => `${group} ${n}`)
    .join(", ")}`
);
for (const entry of unexplained.slice(0, maxFiles)) {
  console.log(entry().join("\n"));
}
if (unexplained.length > maxFiles) {
  console.log(
    `… ${unexplained.length - maxFiles} more files (--files ${unexplained.length} to list all)`
  );
}
process.exit(1);
