#!/usr/bin/env node
// Regression check for scripts/golden/process.mjs signal handling:
//
//   node scripts/golden/selftest.mjs      ~1 s, exit 0 on pass
//
// It reproduces the case from review: a signal arrives while a child is
// running, the child takes 300 ms to exit on SIGTERM, and the code that was
// waiting on it then asks for the next child (as snapshotCli() does). After
// stopAll():
// - the follow-up child was never spawned (no orphan),
// - no child process is left and none is tracked,
// - the run's private TMPDIR is gone.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

import { run, stopAll, tracked } from "./process.mjs";

const TOKEN = `golden-selftest-${process.pid}`;
// Exits 300 ms after SIGTERM, like a server shutting down.
const SLOW_CHILD = `process.on("SIGTERM", () => setTimeout(() => process.exit(0), 300)); setInterval(() => {}, 1000); // ${TOKEN}`;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const processesWithToken = () =>
  execFileSync("ps", ["-eo", "args"], { encoding: "utf8" })
    .split("\n")
    .filter((line) => line.includes(TOKEN) && !line.includes("selftest.mjs"));

const first = run(process.execPath, ["-e", SLOW_CHILD], { timeoutMs: 30_000 });
const followUp = first.then(() =>
  run(process.execPath, ["-e", SLOW_CHILD], { timeoutMs: 30_000 })
);
await sleep(300);
const before = tracked();
assert.equal(before.children, 1, "one child runs before the signal");
assert.equal(before.dirs.length, 1, "it has one temp dir");

await stopAll();
const after = await followUp;

assert.equal(after.status, null, "the follow-up run was refused");
assert.match(after.stderr, /stopping/);
assert.equal(tracked().children, 0, "no child is tracked after stopAll()");
assert.deepEqual(tracked().dirs, [], "no temp dir is tracked after stopAll()");
assert.ok(!existsSync(before.dirs[0]), "the run's temp dir was removed");
await sleep(100);
assert.deepEqual(processesWithToken(), [], "no child process survived");

console.log(
  "golden selftest: pass (no spawn after stop, no orphan, temp dir removed)"
);
