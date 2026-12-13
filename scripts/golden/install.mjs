// Install smoke test for scripts/golden/snapshot.mjs (`--install`).
//
// `shadcn add` of INSTALL_ITEMS from the snapshot's own server into a copy of a
// cached Next.js app, then `tsc --noEmit`. The app (create-next-app + shadcn
// init, pinned versions) is made once under $GOLDEN_INSTALL_DIR, default
// /tmp/8bitcn-golden-install, and copied for every run.
//
//   install/files/<path>      every file the add created or changed, except
//                             package.json: its ranges resolve to whatever npm
//                             has that day (names are in dependencies.txt,
//                             pinned versions in r/*.json)
//   install/dependencies.txt  dependency names it added
//   install/tsc.txt           tsc exit code and output
//
// The template is built in a private folder and renamed into place, so
// snapshots running at the same time never see a half-built one.
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, join, relative } from "node:path";

import { run as runProcess } from "./process.mjs";

const NEXT_VERSION = "16.3.0";
const SHADCN_VERSION = "4.24.1";
const STEP_TIMEOUT_MS = 600_000;
const installDir =
  process.env.GOLDEN_INSTALL_DIR ?? "/tmp/8bitcn-golden-install";
const templateDir = join(
  installDir,
  `template-next${NEXT_VERSION}-shadcn${SHADCN_VERSION}`
);
const SKIP = new Set([
  "node_modules",
  ".next",
  "pnpm-lock.yaml",
  "tsconfig.tsbuildinfo",
  "package.json",
  "components.json",
  ".golden-ready",
]);

// Folders this process owns, removed by cleanupInstall() on a signal.
const owned = new Set();

/** Removes this process's run and template-build folders. */
export function cleanupInstall() {
  for (const dir of owned) {
    rmSync(dir, { recursive: true, force: true });
  }
  owned.clear();
}

/** Components, blocks, a game, theme files and a Radix version. */
export const INSTALL_ITEMS = [
  "button",
  "card",
  "dialog",
  "select",
  "switch",
  "tabs",
  "toast",
  "calendar",
  "health-bar",
  "theme-selector",
  "empty",
  "chart",
  "login-form",
  "not-found-brick-breaker",
  "radix/dialog",
];

async function run(command, args, cwd, log) {
  const result = await runProcess(command, args, {
    cwd,
    env: { ...process.env, CI: "1" },
    timeoutMs: STEP_TIMEOUT_MS,
  });
  log(
    `$ ${command} ${args.join(" ")}${result.timedOut ? " (timed out)" : ""}\n${result.stdout}${result.stderr}`
  );
  return result;
}

const templateReady = () => existsSync(join(templateDir, ".golden-ready"));

async function ensureTemplate(log) {
  if (templateReady()) {
    return;
  }
  // Same folder name as the final one, so create-next-app names the package
  // the same; only the parent is private to this process.
  const buildRoot = join(installDir, `build-${process.pid}`);
  const building = join(buildRoot, basename(templateDir));
  owned.add(buildRoot);
  rmSync(buildRoot, { recursive: true, force: true });
  mkdirSync(buildRoot, { recursive: true });
  try {
    await buildTemplate(building, buildRoot, log);
    // A non-ready template left by an older guard that built in place (or a
    // crash) would make the rename fail with ENOTEMPTY.
    if (existsSync(templateDir) && !templateReady()) {
      rmSync(templateDir, { recursive: true, force: true });
    }
    try {
      renameSync(building, templateDir);
    } catch (error) {
      // Another snapshot finished first: use its template.
      if (!templateReady()) {
        throw error;
      }
    }
  } finally {
    rmSync(buildRoot, { recursive: true, force: true });
    owned.delete(buildRoot);
  }
}

async function buildTemplate(dir, cwd, log) {
  const create = await run(
    "pnpm",
    [
      "dlx",
      `create-next-app@${NEXT_VERSION}`,
      dir,
      "--ts",
      "--tailwind",
      "--app",
      "--no-src-dir",
      "--import-alias",
      "@/*",
      "--use-pnpm",
      "--disable-git",
      "--no-eslint",
      "--no-biome",
      "--no-react-compiler",
      "--no-agents-md",
      "--yes",
    ],
    cwd,
    log
  );
  if (create.status !== 0) {
    throw new Error(`create-next-app failed (exit ${create.status})`);
  }
  const init = await run(
    "pnpm",
    ["dlx", `shadcn@${SHADCN_VERSION}`, "init", "--defaults", "--yes"],
    dir,
    log
  );
  if (init.status !== 0) {
    throw new Error(`shadcn init failed (exit ${init.status})`);
  }
  writeFileSync(join(dir, ".golden-ready"), "");
}

/** Project files, relative, without dependencies and build output. */
function projectFiles(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .filter((path) => !(SKIP.has(path.split("/")[0]) || SKIP.has(path)))
    .sort();
}

const dependencyNames = (dir) => {
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  return new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
};

/** Runs the smoke test against `base`; writes through `save`. */
export async function captureInstall({ base, save, errors, log }) {
  await ensureTemplate(log);
  const workDir = join(installDir, `run-${process.pid}`);
  owned.add(workDir);
  rmSync(workDir, { recursive: true, force: true });
  cpSync(templateDir, workDir, { recursive: true, verbatimSymlinks: true });
  try {
    const configFile = join(workDir, "components.json");
    const config = JSON.parse(readFileSync(configFile, "utf8"));
    config.registries = { "@8bitcn": `${base}/r/{name}.json` };
    writeFileSync(configFile, `${JSON.stringify(config, null, 2)}\n`);

    const add = await run(
      "pnpm",
      [
        "dlx",
        `shadcn@${SHADCN_VERSION}`,
        "add",
        ...INSTALL_ITEMS.map((item) => `@8bitcn/${item}`),
        "--yes",
        "--overwrite",
      ],
      workDir,
      log
    );
    if (add.status !== 0) {
      errors.push(`install: shadcn add exited ${add.status} (see install.log)`);
      return;
    }

    for (const path of projectFiles(workDir)) {
      const after = readFileSync(join(workDir, path));
      const beforeFile = join(templateDir, path);
      if (!(existsSync(beforeFile) && readFileSync(beforeFile).equals(after))) {
        save(`install/files/${path}`, after);
      }
    }
    const before = dependencyNames(templateDir);
    const added = [...dependencyNames(workDir)].filter(
      (name) => !before.has(name)
    );
    save("install/dependencies.txt", `${added.sort().join("\n")}\n`);

    const tsc = await run(
      join(workDir, "node_modules/.bin/tsc"),
      ["--noEmit"],
      workDir,
      log
    );
    const output = `${tsc.stdout}${tsc.stderr}`.replaceAll(workDir, ".");
    save("install/tsc.txt", `exit ${tsc.status}\n${output}`);
    if (tsc.status !== 0) {
      errors.push(
        `install: tsc --noEmit exited ${tsc.status} (see install/tsc.txt)`
      );
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true });
    owned.delete(workDir);
  }
}
