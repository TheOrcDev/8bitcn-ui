#!/usr/bin/env node
// Pixel-border screenshot diff.
//
// Renders every case in cases.tsx twice in the same page slot: once with the
// component files from a git ref ("old", default origin/main) and once with the
// working tree ("new"), then compares the two screenshots pixel by pixel. It
// runs across every site theme, light and dark, a phone and a desktop width
// (the icon button switches border width at `md`), and device pixel ratios 1
// and 2. Any differing pixel fails the run; the report names the cells.
//
//   node scripts/pixel-border-diff/run.mjs                 # full run
//   node scripts/pixel-border-diff/run.mjs --quick         # 3 themes, DPR 1
//   node scripts/pixel-border-diff/run.mjs --ref <git-ref> --group button,alert
//   node scripts/pixel-border-diff/run.mjs --dpr 1,2,1.5 --save-diffs
//
// Uses Playwright's Chromium (or CHROMIUM_PATH). Fonts load from disk only:
// network requests are blocked so both sides render with the same fallbacks.
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, "..", "..");
const require = createRequire(join(repo, "package.json"));
const out = join(repo, "node_modules", ".cache", "pixel-border-diff");

// Component files compared old vs new. Imports between them are rewired so the
// old side is consistently old.
const TARGETS = [
  "components/ui/8bit/button.tsx",
  "components/ui/8bit/legacy/button.tsx",
  "components/ui/8bit/alert.tsx",
  "components/ui/8bit/button-group.tsx",
  "components/ui/8bit/legacy/button-group.tsx",
  "components/ui/8bit/carousel.tsx",
  "components/ui/8bit/legacy/carousel.tsx",
];

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
const ref = opt("ref", "origin/main");
const quick = flag("quick");
const dprs = opt("dpr", quick ? "1" : "1,2")
  .split(",")
  .map(Number);
const onlyGroups = opt("group", "")?.split(",").filter(Boolean);
const saveDiffs = flag("save-diffs");

const ESBUILD_DIR = /^esbuild@\d/;
const TSX_EXT = /\.tsx$/;
const EXTERNAL_URL = /^https?:/;
const UNSAFE_FILE_CHARS = /[^a-z0-9.=-]+/gi;

function findEsbuild() {
  try {
    return require.resolve("esbuild");
  } catch {
    const pnpm = join(repo, "node_modules", ".pnpm");
    const dirs = readdirSync(pnpm)
      .filter((d) => ESBUILD_DIR.test(d))
      .sort((a, b) =>
        b.localeCompare(a, undefined, { numeric: true, sensitivity: "base" })
      );
    if (!dirs.length) {
      throw new Error("esbuild not found in node_modules");
    }
    return join(pnpm, dirs[0], "node_modules", "esbuild", "lib", "main.js");
  }
}

function resolveFromPnpm(pkg, file) {
  try {
    return require.resolve(`${pkg}/${file}`);
  } catch {
    const pnpm = join(repo, "node_modules", ".pnpm");
    const prefix = `${pkg.replace("/", "+")}@`;
    const dirs = readdirSync(pnpm)
      .filter((d) => d.startsWith(prefix))
      .sort((a, b) =>
        b.localeCompare(a, undefined, { numeric: true, sensitivity: "base" })
      );
    return join(pnpm, dirs[0], "node_modules", pkg, file);
  }
}

// 1. Old copies of the target files.
rmSync(out, { force: true, recursive: true });
const oldRoot = join(out, "old");
const keyOf = (p) => p.replace("components/ui/8bit/", "").replace(TSX_EXT, "");
for (const target of TARGETS) {
  let src;
  try {
    src = execFileSync("git", ["show", `${ref}:${target}`], {
      cwd: repo,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    console.error(`skip ${target}: not in ${ref}`);
    continue;
  }
  for (const other of TARGETS) {
    const spec = `@/components/ui/8bit/${keyOf(other)}`;
    src = src.replaceAll(
      `"${spec}"`,
      `"${join(oldRoot, other.replace(TSX_EXT, ""))}"`
    );
  }
  const dest = join(oldRoot, target);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, src);
}

// 2. Entry bundle.
const imports = [];
const sides = { new: [], old: [] };
TARGETS.forEach((target, i) => {
  const key = keyOf(target);
  imports.push(`import * as n${i} from "@/${target.replace(TSX_EXT, "")}";`);
  imports.push(
    `import * as o${i} from "${join(oldRoot, target.replace(TSX_EXT, ""))}";`
  );
  sides.new.push(`"${key}": n${i}`);
  sides.old.push(`"${key}": o${i}`);
});
const entry = `${imports.join("\n")}
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { groups } from "${join(here, "cases")}";
const sides = { new: { ${sides.new.join(", ")} }, old: { ${sides.old.join(", ")} } };
const root = createRoot(document.getElementById("root"));
window.__groups = groups.map((g) => g.id);
window.__show = (side, id) => {
  const g = groups.find((x) => x.id === id);
  flushSync(() => root.render(null));
  flushSync(() => root.render(g.render(sides[side])));
  for (const el of document.querySelectorAll("[data-focus] button, [data-focus] a")) el.focus({ focusVisible: true });
};
`;
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "entry.tsx"), entry);
const esbuild = await import(pathToFileURL(findEsbuild()).href);
await esbuild.build({
  alias: { "@": repo },
  bundle: true,
  define: { "process.env.NODE_ENV": '"production"' },
  entryPoints: [join(out, "entry.tsx")],
  format: "iife",
  jsx: "automatic",
  loader: { ".css": "empty", ".png": "empty", ".svg": "empty" },
  logLevel: "error",
  minify: false,
  nodePaths: [join(repo, "node_modules")],
  outfile: join(out, "bundle.js"),
  platform: "browser",
});

// 3. Site CSS, compiled with Tailwind so it includes both sides' classes.
const postcss = (
  await import(pathToFileURL(resolveFromPnpm("postcss", "lib/postcss.js")).href)
).default;
const tailwind = (
  await import(
    pathToFileURL(resolveFromPnpm("@tailwindcss/postcss", "dist/index.js")).href
  )
).default;
const cssIn = join(out, "site.src.css");
writeFileSync(
  cssIn,
  `@import "${relative(out, join(repo, "app/globals.css"))}";
@import "${relative(out, join(repo, "components/ui/8bit/styles/retro.css"))}";
@source "${relative(out, oldRoot)}";
@source "${relative(out, here)}";
`
);
const css = await postcss([tailwind({ base: repo })]).process(
  readFileSync(cssIn, "utf8"),
  {
    from: cssIn,
  }
);
writeFileSync(join(out, "site.css"), css.css);
const themes = [
  ...new Set(
    [
      ...readFileSync(
        join(repo, "app/site-themes.generated.css"),
        "utf8"
      ).matchAll(/^\.theme-([a-z0-9-]+)\s*\{/gm),
    ].map((m) => m[1])
  ),
];
const themeList = quick
  ? themes.filter((t) => ["default", "gameboy", "soft-pop"].includes(t))
  : themes;

// 4. Screenshots.
const { chromium } = await import(
  pathToFileURL(resolveFromPnpm("playwright-core", "index.mjs")).href
);
const browser = await chromium.launch({
  args: ["--no-sandbox", "--font-render-hinting=none"],
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const html = (theme, dark) =>
  `<!doctype html><html class="theme-${theme}${dark ? " dark" : ""}"><head><meta charset="utf-8"><link rel="stylesheet" href="site.css"><style>body{margin:0}#root{display:inline-block;padding:16px}</style></head><body class="theme-${theme}"><div id="root"></div><script src="bundle.js"></script></body></html>`;

const compare = (page, a, b, dpr) =>
  page.evaluate(
    async ([a, b, dpr]) => {
      const load = (s) =>
        new Promise((r) => {
          const i = new Image();
          i.onload = () => r(i);
          i.src = `data:image/png;base64,${s}`;
        });
      const [ia, ib] = await Promise.all([load(a), load(b)]);
      if (ia.width !== ib.width || ia.height !== ib.height) {
        return { count: -1, size: [ia.width, ia.height, ib.width, ib.height] };
      }
      const get = (i) => {
        const c = new OffscreenCanvas(i.width, i.height);
        const x = c.getContext("2d");
        x.drawImage(i, 0, 0);
        return x.getImageData(0, 0, i.width, i.height).data;
      };
      const da = get(ia);
      const db = get(ib);
      const rootBox = document.getElementById("root").getBoundingClientRect();
      const cells = [...document.querySelectorAll("[data-case]")].map((el) => {
        const r = el.getBoundingClientRect();
        return {
          id: el.dataset.case,
          x0: (r.left - rootBox.left) * dpr,
          x1: (r.right - rootBox.left) * dpr,
          y0: (r.top - rootBox.top) * dpr,
          y1: (r.bottom - rootBox.top) * dpr,
        };
      });
      let count = 0;
      let maxd = 0;
      const hit = new Map();
      for (let p = 0; p < da.length; p += 4) {
        const d = Math.max(
          Math.abs(da[p] - db[p]),
          Math.abs(da[p + 1] - db[p + 1]),
          Math.abs(da[p + 2] - db[p + 2]),
          Math.abs(da[p + 3] - db[p + 3])
        );
        if (!d) {
          continue;
        }
        count++;
        maxd = Math.max(maxd, d);
        const n = p / 4;
        const x = n % ia.width;
        const y = Math.floor(n / ia.width);
        const cell = cells.find(
          (c) => x >= c.x0 && x < c.x1 && y >= c.y0 && y < c.y1
        );
        const id = cell ? cell.id : "(outside cells)";
        hit.set(id, (hit.get(id) || 0) + 1);
      }
      return { cells: [...hit.entries()], count, maxd };
    },
    [a.toString("base64"), b.toString("base64"), dpr]
  );

const configs = [];
for (const dpr of dprs) {
  for (const width of [390, 1280]) {
    for (const theme of themeList) {
      for (const dark of [false, true]) {
        configs.push({ dark, dpr, theme, width });
      }
    }
  }
}

writeFileSync(join(out, "index.html"), html("default", false));
const failures = [];
let shots = 0;
let focusChecked = false;
const started = Date.now();
const CONCURRENCY = 3;
async function shoot(page, root, side, id) {
  await page.evaluate(([s, g]) => window.__show(s, g), [side, id]);
  if (!focusChecked && side === "new" && id === "button") {
    focusChecked = true;
    const fv = await page.evaluate(() =>
      document.activeElement?.matches(":focus-visible")
    );
    if (fv === false) {
      console.warn("warning: focus cases are not :focus-visible");
    }
  }
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  );
  shots++;
  return root.screenshot({ animations: "disabled", caret: "hide" });
}

async function diffGroup(page, root, id, { dark, dpr, theme, width }) {
  const before = await shoot(page, root, "old", id);
  const after = await shoot(page, root, "new", id);
  if (before.equals(after)) {
    return;
  }
  const d = await compare(page, before, after, dpr);
  if (d.count === 0) {
    return;
  }
  const label = `${id} theme=${theme} ${dark ? "dark" : "light"} w=${width} dpr=${dpr}`;
  failures.push({ label, ...d });
  if (saveDiffs) {
    const base = join(out, "diffs", label.replace(UNSAFE_FILE_CHARS, "_"));
    mkdirSync(dirname(base), { recursive: true });
    writeFileSync(`${base}.old.png`, before);
    writeFileSync(`${base}.new.png`, after);
  }
}

async function runConfig({ dpr, width, theme, dark }) {
  const context = await browser.newContext({
    deviceScaleFactor: dpr,
    viewport: { height: 900, width },
  });
  await context.route(EXTERNAL_URL, (r) => r.abort());
  const page = await context.newPage();
  const file = join(
    out,
    `page-${theme}-${dark ? "d" : "l"}-${width}-${dpr}.html`
  );
  writeFileSync(file, html(theme, dark));
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(() => window.__groups);
  // A key press makes later programmatic focus count as :focus-visible.
  await page.keyboard.press("Shift");
  const ids = (await page.evaluate(() => window.__groups)).filter(
    (g) => !onlyGroups?.length || onlyGroups.includes(g)
  );
  const root = page.locator("#root");
  for (const id of ids) {
    await diffGroup(page, root, id, { dark, dpr, theme, width });
  }
  if (
    process.env.PIXEL_DIFF_SAMPLE ===
    `${theme}-${dark ? "dark" : "light"}-${width}-${dpr}`
  ) {
    for (const id of ids) {
      await page.evaluate(([g]) => window.__show("new", g), [id]);
      writeFileSync(join(out, `sample-${id}.png`), await root.screenshot());
    }
  }
  await context.close();
}
const queue = [...configs];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) {
      await runConfig(queue.shift());
    }
  })
);
await browser.close();

const secs = ((Date.now() - started) / 1000).toFixed(0);
console.log(
  `pixel-border-diff: ${configs.length} configs (${themeList.length} themes x light/dark x 390/1280 px x DPR ${dprs.join("/")}), ${shots} screenshots, ${secs}s, ref ${ref}`
);
if (!failures.length) {
  console.log("PASS: every screenshot is pixel-identical");
  process.exit(0);
}
console.log(`FAIL: ${failures.length} screenshot pairs differ`);
for (const f of failures.slice(0, 60)) {
  const cells = f.cells
    ? f.cells.map(([id, n]) => `${id}(${n})`).join(", ")
    : `size ${f.size}`;
  console.log(
    `  ${f.label}: ${f.count} px, max channel delta ${f.maxd ?? "-"}: ${cells}`
  );
}
if (saveDiffs) {
  console.log(`diff PNGs in ${join(out, "diffs")}`);
}
process.exit(1);
