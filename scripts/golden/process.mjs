// Child processes for scripts/golden: the `next start` server and the tools
// the snapshot runs (agent CLI, checks, shadcn, tsc).
//
// Every child runs in its own process group, so a timeout or Ctrl-C kills it
// with everything it started (Chromium included), and gets a private TMPDIR
// that's removed afterwards.
import { spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdtempSync,
  openSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

const HOST = "127.0.0.1";
const READY_TIMEOUT_MS = 60_000;
const STOP_GRACE_MS = 5000;
const POLL_MS = 250;

const live = new Set();

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function killGroup(pid, signal) {
  try {
    process.kill(-pid, signal);
  } catch {
    // Already gone.
  }
}

/** SIGTERM the child's group, wait, then SIGKILL whatever is left. */
async function stopChild(child) {
  if (child.exitCode === null && child.signalCode === null) {
    const exited = new Promise((done) => child.once("exit", done));
    killGroup(child.pid, "SIGTERM");
    const timer = setTimeout(
      () => killGroup(child.pid, "SIGKILL"),
      STOP_GRACE_MS
    );
    await exited;
    clearTimeout(timer);
  }
  // Grandchildren (Chromium) can outlive the group leader.
  killGroup(child.pid, "SIGKILL");
  live.delete(child);
}

/** Stops every child still running; for signal handlers. */
export async function stopAll() {
  await Promise.all([...live].map(stopChild));
}

function portFree(port) {
  return new Promise((done) => {
    const probe = createServer();
    probe.once("error", () => done(false));
    probe.listen(port, HOST, () => probe.close(() => done(true)));
  });
}

/**
 * Runs `command` to completion: `{ status, stdout, stderr, timedOut }`.
 * On timeout the whole process group is killed.
 */
export function run(command, args, { cwd, env = process.env, timeoutMs }) {
  const tmp = mkdtempSync(join(tmpdir(), "golden-run-"));
  const child = spawn(command, args, {
    cwd,
    env: { ...env, TMPDIR: tmp },
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  live.add(child);
  let stdout = "";
  let stderr = "";
  child.stdout.on("data", (chunk) => {
    stdout += chunk;
  });
  child.stderr.on("data", (chunk) => {
    stderr += chunk;
  });
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    killGroup(child.pid, "SIGKILL");
  }, timeoutMs);
  return new Promise((done) => {
    const finish = async (status) => {
      clearTimeout(timer);
      await stopChild(child);
      rmSync(tmp, { recursive: true, force: true });
      done({ status, stdout, stderr, timedOut });
    };
    child.once("error", (error) => {
      stderr += String(error);
      finish(null);
    });
    child.once("close", (code) => finish(timedOut ? null : code));
  });
}

/**
 * Starts `next start` for `appDir` on 127.0.0.1:`port` and waits until it
 * answers. Fails when the port is taken (never snapshots someone else's
 * server) or when the server exits first. Returns `{ stop }`.
 */
export async function startServer({ appDir, port, logFile }) {
  if (!existsSync(join(appDir, ".next/BUILD_ID"))) {
    throw new Error(
      `No production build in ${appDir}: run \`pnpm build\` first.`
    );
  }
  if (!(await portFree(port))) {
    throw new Error(`Port ${port} is in use: stop that server or pass --port.`);
  }
  const log = openSync(logFile, "w");
  const child = spawn(
    join(appDir, "node_modules/.bin/next"),
    ["start", "-H", HOST, "-p", String(port)],
    { cwd: appDir, stdio: ["ignore", log, log], detached: true }
  );
  live.add(child);
  let spawnError = null;
  child.once("error", (error) => {
    spawnError = error;
  });
  let closed = false;
  const stop = async () => {
    if (!spawnError) {
      await stopChild(child);
    }
    live.delete(child);
    if (!closed) {
      closed = true;
      closeSync(log);
    }
  };

  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (spawnError) {
      await stop();
      throw new Error(`could not start next: ${spawnError.message}`);
    }
    if (child.exitCode !== null || child.signalCode !== null) {
      await stop();
      const tail = readFileSync(logFile, "utf8").trim().split("\n").slice(-5);
      throw new Error(`next start exited early:\n  ${tail.join("\n  ")}`);
    }
    try {
      const res = await fetch(`http://${HOST}:${port}/robots.txt`);
      if (res.ok) {
        return { stop };
      }
    } catch {
      // Not listening yet.
    }
    await sleep(POLL_MS);
  }
  await stop();
  throw new Error(`next start on :${port} not ready after 60s`);
}
