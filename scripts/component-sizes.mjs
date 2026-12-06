#!/usr/bin/env node
// Client JS cost of every 8bit component, UI SDK flavour and its Radix twin.
//
// Each component file is bundled on its own with esbuild (minified, ESM,
// browser, production, code splitting on) with react, react-dom and next
// external, then compressed. The primary metric is the min+gzip (level 9) size
// of the initial JS: the entry chunk and what it imports statically. Chunks
// reached only through import() are reported apart as lazy, the way Next.js
// would split them. Brotli (quality 11) is reported alongside. Per-package
// attribution comes from the esbuild metafile (bytesInOutput of the initial
// chunks, minified but uncompressed).
//
//   node scripts/component-sizes.mjs                 markdown table to stdout
//   node scripts/component-sizes.mjs --json out.json also write raw JSON
//   node scripts/component-sizes.mjs --check         exit 1 on budget overruns
//   node scripts/component-sizes.mjs --update        rewrite the budgets file
//   node scripts/component-sizes.mjs --primitives    add primitive-only rows
//   node scripts/component-sizes.mjs dialog select   measure some components
//
// esbuild is not a direct dependency of this repo. It is resolved from the
// root first, then through packages that depend on it (fumadocs-mdx, vite via
// vitest, tsx via drizzle-kit), so no extra install is needed.
import {
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const budgetsPath = join(root, "scripts/component-size-budgets.json");
const SDK_DIR = "components/ui/8bit";
const LEGACY_DIR = "components/ui/8bit/legacy";
const COMPONENT_FILE = /^[\w-]+\.tsx$/;
const TEST_FILE = /\.test\.tsx$/;
const TSX_EXTENSION = /\.tsx$/;
const DIST_PREFIX = /^dist\//;
const PACKAGE_PATH =
  /node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?((?:@[^/]+\/)?[^/]+)\/(.*)$/;
const KB = 1024;
const HEADROOM = 1.1;
const TOP_PACKAGES = 5;
const TOP_MODULES = 8;
const APP = "(8bitcn)";
const CORE = "@ui-sdk/core";
const EXTERNAL = [
  "react",
  "react-dom",
  "react/*",
  "react-dom/*",
  "next",
  "next/*",
];

// Shared code every component pulls in: the class-name helpers.
const SHARED_BASELINE = {
  key: "shared",
  label: "shared baseline: cn + cva (react excluded)",
  entry:
    'export { cn } from "@/lib/utils"; export { cva } from "class-variance-authority";',
};

// Primitive-only entries (no 8bitcn code): what each library costs by itself.
// [name, UI SDK subpath (every export), radix-ui namespaces (every part)].
// Radix has no Button, so Slot (what a shadcn Button uses) stands in; the UI
// SDK Menu covers dropdown and context menus, so both Radix menus are counted.
const PRIMITIVES = [
  ["button", "@ui-sdk/react/button", "Slot"],
  ["dialog", "@ui-sdk/react/dialog", "Dialog"],
  ["alert-dialog", "@ui-sdk/react/alert-dialog", "AlertDialog"],
  ["popover", "@ui-sdk/react/popover", "Popover"],
  ["tooltip", "@ui-sdk/react/tooltip", "Tooltip"],
  ["menu", "@ui-sdk/react/menu", "DropdownMenu, ContextMenu"],
  ["select", "@ui-sdk/react/select", "Select"],
  ["tabs", "@ui-sdk/react/tabs", "Tabs"],
  ["accordion", "@ui-sdk/react/accordion", "Accordion"],
  ["checkbox", "@ui-sdk/react/checkbox", "Checkbox"],
  ["switch", "@ui-sdk/react/switch", "Switch"],
  ["slider", "@ui-sdk/react/slider", "Slider"],
  ["progress", "@ui-sdk/react/progress", "Progress"],
];

// ---------------------------------------------------------------- arguments

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const jsonIndex = args.indexOf("--json");
const jsonPath = jsonIndex === -1 ? null : args[jsonIndex + 1];
if (jsonIndex !== -1 && !jsonPath) {
  console.error("--json needs a path");
  process.exit(2);
}
const check = flag("--check");
const update = flag("--update");
const withPrimitives = flag("--primitives");
const only = new Set(
  args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--json")
);
if (update && only.size > 0) {
  console.error("--update measures every component; drop the names");
  process.exit(2);
}

// ---------------------------------------------------------------- esbuild

function resolveEsbuild() {
  const tried = [];
  const attempt = (from) => {
    try {
      return createRequire(from).resolve("esbuild");
    } catch {
      tried.push(from);
      return null;
    }
  };
  const direct = attempt(join(root, "package.json"));
  if (direct) {
    return direct;
  }
  const via = [
    ["fumadocs-mdx"],
    ["vitest", "vite"],
    ["drizzle-kit", "tsx"],
    ["drizzle-kit"],
  ];
  for (const chain of via) {
    let dir = root;
    try {
      for (const pkg of chain) {
        dir = realpathSync(join(dir, "node_modules", pkg));
        // pnpm puts a package's own dependencies next to it.
        dir = join(dir, pkg.includes("/") ? "../.." : "..", "..");
      }
    } catch {
      continue;
    }
    const found = attempt(join(dir, "node_modules", "package.json"));
    if (found) {
      return found;
    }
  }
  throw new Error(
    `esbuild not found (tried ${tried.join(", ")}). Run pnpm install.`
  );
}

const esbuildPath = resolveEsbuild();
const esbuild = await import(pathToFileURL(esbuildPath).href);

// ---------------------------------------------------------------- measuring

function packageOf(path) {
  const match = path.match(PACKAGE_PATH);
  return match ? { pkg: match[1], file: match[2] } : { pkg: APP, file: path };
}

// Groups @ui-sdk/core files by their first two dist folders
// (dist/components/dialog/..., dist/foundation/popups/...).
function coreModule(file) {
  const parts = file.replace(DIST_PREFIX, "").split("/");
  return parts.length > 2 ? parts.slice(0, 2).join("/") : parts.join("/");
}

function topEntries(map, limit) {
  return Object.fromEntries(
    Object.entries(map)
      .filter(([, bytes]) => bytes > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
  );
}

const compress = (bytes) => ({
  gzip: gzipSync(bytes, { level: 9 }).length,
  brotli: brotliCompressSync(bytes, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
  }).length,
});

const concat = (files) => Buffer.concat(files.map((file) => file.contents));

// Output chunks reachable from `start` through imports of the given kinds.
function reachable(outputs, start, kinds) {
  const seen = new Set();
  const queue = [...start];
  while (queue.length > 0) {
    const key = queue.pop();
    if (seen.has(key) || !outputs[key]) {
      continue;
    }
    seen.add(key);
    for (const dep of outputs[key].imports) {
      if (kinds.has(dep.kind) && !dep.external) {
        queue.push(dep.path);
      }
    }
  }
  return seen;
}

const STATIC = new Set(["import-statement"]);
const ANY = new Set(["import-statement", "dynamic-import"]);

// Initial: the entry chunk plus every chunk it imports statically, what loads
// up front. Lazy: chunks the initial code reaches through import(), loaded on
// demand. esbuild also emits chunks for import() calls in modules that were
// tree-shaken away; nothing reaches those, so they count nowhere.
function splitOutputs(outputs) {
  const entry = Object.keys(outputs).find(
    (key) => outputs[key].entryPoint === "<stdin>"
  );
  const initial = reachable(outputs, [entry], STATIC);
  const lazy = reachable(outputs, initial, ANY);
  for (const key of initial) {
    lazy.delete(key);
  }
  return { initial, lazy };
}

async function measure(entry) {
  try {
    const result = await esbuild.build({
      stdin: { contents: entry, resolveDir: root, loader: "tsx" },
      absWorkingDir: root,
      bundle: true,
      minify: true,
      write: false,
      splitting: true,
      outdir: "out",
      format: "esm",
      platform: "browser",
      target: "es2022",
      jsx: "automatic",
      external: EXTERNAL,
      alias: { "@": root },
      loader: {
        ".css": "empty",
        ".png": "empty",
        ".svg": "empty",
        ".woff2": "empty",
      },
      define: { "process.env.NODE_ENV": '"production"' },
      logLevel: "silent",
      metafile: true,
    });
    const { outputs } = result.metafile;
    const { initial, lazy: lazyKeys } = splitOutputs(outputs);
    const keyOf = (file) => relative(root, file.path).replaceAll("\\", "/");
    const initialFiles = result.outputFiles.filter((f) =>
      initial.has(keyOf(f))
    );
    const lazyFiles = result.outputFiles.filter((f) => lazyKeys.has(keyOf(f)));
    const packages = {};
    const core = {};
    for (const key of initial) {
      for (const [path, info] of Object.entries(outputs[key].inputs)) {
        const { pkg, file } = packageOf(path);
        packages[pkg] = (packages[pkg] ?? 0) + info.bytesInOutput;
        if (pkg === CORE) {
          const mod = coreModule(file);
          core[mod] = (core[mod] ?? 0) + info.bytesInOutput;
        }
      }
    }
    const js = concat(initialFiles);
    const lazy = concat(lazyFiles);
    return {
      raw: js.length,
      ...compress(js),
      ...(lazy.length > 0
        ? { lazyRaw: lazy.length, lazyGzip: compress(lazy).gzip }
        : {}),
      corePackageBytes: packages[CORE] ?? 0,
      packages: topEntries(packages, TOP_PACKAGES),
      ...(packages[CORE] ? { coreModules: topEntries(core, TOP_MODULES) } : {}),
    };
  } catch (error) {
    return { error: String(error.message).split("\n")[0].slice(0, 200) };
  }
}

// Runs async jobs with bounded concurrency: one esbuild service, a few
// builds in flight, so memory stays low.
async function pool(jobs, size) {
  const results = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  };
  await Promise.all(Array.from({ length: size }, worker));
  return results;
}

const componentFiles = (dir) =>
  readdirSync(join(root, dir))
    .filter((file) => COMPONENT_FILE.test(file) && !TEST_FILE.test(file))
    .map((file) => file.replace(TSX_EXTENSION, ""))
    .sort();

const sdkNames = componentFiles(SDK_DIR);
const legacyNames = new Set(componentFiles(LEGACY_DIR));
const names = only.size > 0 ? sdkNames.filter((n) => only.has(n)) : sdkNames;
const exportAll = (dir, name) => `export * from "@/${dir}/${name}";`;
const exportNs = (dir, list, prefix) =>
  list
    .map(
      (name) =>
        `export * as ${prefix}_${name.replace(/\W/g, "_")} from "@/${dir}/${name}";`
    )
    .join("\n");

const started = performance.now();
const jobs = [];
const components = names.map((name) => ({
  name,
  sdk: null,
  radix: legacyNames.has(name) ? null : undefined,
}));
for (const row of components) {
  jobs.push(async () => {
    row.sdk = await measure(exportAll(SDK_DIR, row.name));
  });
  if (row.radix === null) {
    jobs.push(async () => {
      row.radix = await measure(exportAll(LEGACY_DIR, row.name));
    });
  }
}

const baselines = [{ ...SHARED_BASELINE }];
for (const baseline of baselines) {
  jobs.push(async () => {
    Object.assign(baseline, await measure(baseline.entry));
  });
}

// Whole-library bundles: what an app pays when it uses every component
// (shared code counted once).
const paired = sdkNames.filter((name) => legacyNames.has(name));
const totals =
  only.size > 0
    ? []
    : [
        {
          key: "all-sdk",
          label: `all ${sdkNames.length} UI SDK components`,
          entry: exportNs(SDK_DIR, sdkNames, "S"),
        },
        {
          key: "paired-sdk",
          label: `the ${paired.length} UI SDK components with a Radix twin`,
          entry: exportNs(SDK_DIR, paired, "S"),
        },
        {
          key: "all-radix",
          label: `all ${legacyNames.size} Radix components`,
          entry: exportNs(LEGACY_DIR, [...legacyNames], "L"),
        },
      ];
for (const total of totals) {
  jobs.push(async () => {
    Object.assign(total, await measure(total.entry));
  });
}

const primitives = withPrimitives
  ? PRIMITIVES.map(([name, sdkPath, radixName]) => ({
      name,
      sdkEntry: `export * from "${sdkPath}";`,
      radixEntry: `export { ${radixName} } from "radix-ui";`,
    }))
  : [];
for (const row of primitives) {
  jobs.push(async () => {
    row.sdk = await measure(row.sdkEntry);
  });
  jobs.push(async () => {
    row.radix = await measure(row.radixEntry);
  });
}

await pool(jobs, Math.min(4, availableParallelism()));
await esbuild.stop?.();
const seconds = (performance.now() - started) / 1000;

// ---------------------------------------------------------------- output

const kb = (bytes) => (bytes / KB).toFixed(1);
const cell = (m, key) => {
  if (m === undefined) {
    return "–";
  }
  return m.error ? "ERR" : kb(m[key]);
};
const delta = (sdk, radix) => {
  if (!(sdk && radix) || sdk.error || radix.error) {
    return "–";
  }
  const d = sdk.gzip - radix.gzip;
  return `${d > 0 ? "+" : ""}${kb(d)}`;
};
const pkgList = (m, limit = 3) =>
  m && !m.error
    ? Object.entries(m.packages)
        .slice(0, limit)
        .map(([pkg, bytes]) => `${pkg} ${kb(bytes)}`)
        .join(", ")
    : "";

const esbuildVersion = esbuild.version;
const lines = [
  `## Component client JS (KB, min+gzip / brotli; esbuild ${esbuildVersion}; react, react-dom, next external)`,
  "",
  "Initial JS only. Chunks reached through import() are left out and shown as lazy gzip.",
  "",
  "| Component | UI SDK gzip | UI SDK br | Radix gzip | Radix br | Δ gzip | Lazy gzip (SDK / Radix) | Top packages, UI SDK (KB min) | Top packages, Radix (KB min) |",
  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |",
];
const lazyCell = (m) => (m?.lazyGzip ? kb(m.lazyGzip) : "–");
for (const row of components) {
  lines.push(
    `| ${row.name} | ${cell(row.sdk, "gzip")} | ${cell(row.sdk, "brotli")} | ${cell(row.radix, "gzip")} | ${cell(row.radix, "brotli")} | ${delta(row.sdk, row.radix)} | ${lazyCell(row.sdk)} / ${lazyCell(row.radix)} | ${pkgList(row.sdk)} | ${pkgList(row.radix)} |`
  );
}
lines.push("");
for (const item of [...baselines, ...totals]) {
  lines.push(
    `- ${item.label}: ${cell(item, "gzip")} KB gzip, ${cell(item, "brotli")} KB br, ${cell(item, "raw")} KB min (${pkgList(item, 4)})`
  );
}
if (primitives.length > 0) {
  lines.push(
    "",
    "### Primitives only (no 8bitcn code)",
    "",
    "| Primitive | UI SDK gzip | UI SDK br | UI SDK lazy gzip | @ui-sdk/core KB min | Radix gzip | Radix br |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |"
  );
  for (const row of primitives) {
    lines.push(
      `| ${row.name} | ${cell(row.sdk, "gzip")} | ${cell(row.sdk, "brotli")} | ${lazyCell(row.sdk)} | ${cell(row.sdk, "corePackageBytes")} | ${cell(row.radix, "gzip")} | ${cell(row.radix, "brotli")} |`
    );
  }
}
lines.push("", `Measured ${jobs.length} bundles in ${seconds.toFixed(1)} s.`);
console.log(lines.join("\n"));

if (jsonPath) {
  writeFileSync(
    jsonPath,
    `${JSON.stringify(
      {
        esbuild: esbuildVersion,
        units: "bytes",
        components,
        baselines,
        totals,
        primitives,
      },
      null,
      1
    )}\n`
  );
}

// ---------------------------------------------------------------- budgets

const budgetOf = (m) => Math.ceil(((m.gzip / KB) * HEADROOM) / 0.5) * 0.5;

if (update) {
  const budgetComponents = {};
  for (const row of components) {
    if (row.sdk?.error || row.radix?.error) {
      console.error(`Cannot set a budget for ${row.name}: build failed.`);
      process.exit(1);
    }
    budgetComponents[row.name] = {
      sdk: budgetOf(row.sdk),
      ...(row.radix ? { radix: budgetOf(row.radix) } : {}),
    };
  }
  const budgetTotals = Object.fromEntries(
    totals.map((total) => [total.key, budgetOf(total)])
  );
  const budgets = {
    $comment:
      "Client JS budgets in KB min+gzip (1 KB = 1024 bytes), checked by `pnpm size:components --check`. Regenerate with `pnpm size:components --update` (measured size + 10%, rounded up to 0.5 KB) when a size change is intended.",
    components: budgetComponents,
    totals: budgetTotals,
  };
  writeFileSync(budgetsPath, `${JSON.stringify(budgets, null, 2)}\n`);
  console.log(`\nWrote ${budgetsPath}`);
}

if (check) {
  const budgets = JSON.parse(readFileSync(budgetsPath, "utf8"));
  const over = [];
  const missing = [];
  const failed = [];
  const verify = (label, m, budget) => {
    if (m.error) {
      failed.push(`${label}: ${m.error}`);
    } else if (typeof budget !== "number") {
      missing.push(label);
    } else if (m.gzip / KB > budget) {
      over.push(
        `${label}: ${kb(m.gzip)} KB gzip > budget ${budget} KB (+${kb(m.gzip - budget * KB)} KB)`
      );
    }
  };
  for (const row of components) {
    const budget = budgets.components?.[row.name];
    verify(`${row.name} (UI SDK)`, row.sdk, budget?.sdk);
    if (row.radix) {
      verify(`${row.name} (Radix)`, row.radix, budget?.radix);
    }
  }
  for (const total of totals) {
    verify(`total: ${total.label}`, total, budgets.totals?.[total.key]);
  }
  for (const item of [...baselines, ...totals]) {
    if (item.error) {
      failed.push(`${item.label}: ${item.error}`);
    }
  }
  const stale = Object.keys(budgets.components ?? {}).filter(
    (name) => !sdkNames.includes(name)
  );
  if (stale.length > 0) {
    console.warn(
      `\nWarning: budgets for components that no longer exist: ${stale.join(", ")}`
    );
  }
  const problems = [
    ...failed.map((line) => `build failed  ${line}`),
    ...over.map((line) => `over budget   ${line}`),
    ...missing.map((line) => `no budget     ${line}`),
  ];
  if (problems.length > 0) {
    console.error(
      `\nComponent size check failed (${problems.length}):\n  ${problems.join("\n  ")}\n\nIf the change is intended, run \`pnpm size:components --update\` and commit scripts/component-size-budgets.json.`
    );
    process.exit(1);
  }
  console.log(
    "\nComponent size check passed: every component is within budget."
  );
}
