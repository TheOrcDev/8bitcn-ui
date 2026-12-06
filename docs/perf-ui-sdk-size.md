# DRAFT: upstream issue for vercel-labs/ui (not filed)

> Draft only. Not posted anywhere. Numbers were measured on 2026-12-06 with
> `pnpm size:components --primitives` (scripts/component-sizes.mjs) and the
> standalone repro below. Re-measure before filing if the versions changed.

---

## Title

Client bundle cost of `@ui-sdk/react` primitives is 2–5× the Radix equivalent (Dialog 36 KB vs 12 KB gzip, Select 58 KB vs 27 KB)

## Summary

We ship a component library in two flavours, one on `@ui-sdk/react` + `@ui-sdk/core` and one on `radix-ui`, with the same styling. In a production esbuild bundle (minified, React external) the UI SDK primitives alone, without any of our code, come out at:

- **Dialog:** 36.0 KB gzip vs 11.7 KB for `radix-ui` Dialog (3.1×)
- **Select:** 58.3 KB vs 26.9 KB (2.2×)
- **Menu:** 50.3 KB vs 28.1 KB for Radix DropdownMenu + ContextMenu (1.8×)
- **Button alone:** 12.8 KB, against 1.2 KB for Radix Slot (Radix has no Button)

`@ui-sdk/core` makes up 70–87% of the minified bytes in each case. Tree-shaking does work: a bare `import "@ui-sdk/react/dialog"` bundles to 0 bytes, and `@ui-sdk/react` imports core through subpaths, not the root barrel. Most of the size seems to come from code that every primitive reaches: a shared runtime of about 18–30 KB minified (`foundation/kernel` plus `use-primitive` in the React package) and, for overlays, the popup layer in `foundation/popups` (26–35 KB minified).

We'd like to know whether reducing this is on the roadmap. We'd also welcome guidance on what a consumer can do now, for example a lighter entry point or opting out of features.

## Environment

| Package | Version (from pnpm-lock.yaml) |
| --- | --- |
| `@ui-sdk/react` | 0.1.0-beta.24 |
| `@ui-sdk/core` | 0.1.0-beta.24 |
| `radix-ui` | 1.6.1 |
| `react`, `react-dom` | 19.2.7 (external, not counted) |
| `esbuild` | 0.28.1 |
| Node | 26.14 (`zlib` gzip level 9, brotli quality 11) |

## Primitive-only sizes (no styling, no app code)

Every export of the UI SDK subpath against every part of the matching `radix-ui` namespace. "Initial" means the entry chunk plus the chunks it imports statically. Chunks reached through `import()` are left out (see "Lazy chunks" below). KB = 1024 bytes.

| Primitive | UI SDK gzip | UI SDK brotli | `@ui-sdk/core` KB min (share of min JS) | Radix gzip | Radix brotli | Ratio (gzip) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| button (Radix: `Slot`) | 12.8 | 11.7 | 22.2 (70%) | 1.2 | 1.1 | 10.9× |
| dialog | 36.0 | 32.6 | 80.0 (84%) | 11.7 | 10.6 | 3.1× |
| alert-dialog | 35.7 | 32.4 | 79.5 (84%) | 12.1 | 10.9 | 3.0× |
| popover | 39.3 | 35.4 | 88.5 (85%) | 21.8 | 19.5 | 1.8× |
| tooltip | 38.5 | 34.6 | 87.6 (86%) | 17.2 | 15.4 | 2.2× |
| menu (Radix: `DropdownMenu` + `ContextMenu`) | 50.3 | 45.1 | 116.0 (85%) | 28.1 | 24.9 | 1.8× |
| select | 58.3 | 51.9 | 136.9 (87%) | 26.9 | 24.0 | 2.2× |
| tabs | 23.8 | 21.7 | 51.0 (82%) | 5.4 | 4.9 | 4.4× |
| accordion | 19.5 | 17.8 | 39.6 (79%) | 5.3 | 4.7 | 3.7× |
| checkbox | 20.4 | 18.6 | 41.5 (77%) | 4.4 | 3.9 | 4.7× |
| switch | 16.0 | 14.6 | 28.8 (71%) | 3.5 | 3.1 | 4.6× |
| slider | 22.6 | 20.6 | 44.8 (77%) | 6.0 | 5.3 | 3.8× |
| progress | 12.7 | 11.7 | 20.5 (65%) | 2.3 | 2.1 | 5.4× |

Code shared between primitives is paid once per app. Bundling button, checkbox, dialog, menu, popover, select, tabs and tooltip together gives **92.9 KB gzip** for UI SDK (230.7 KB of it `@ui-sdk/core`, minified) and **40.1 KB gzip** for the matching Radix parts (2.3×).

## In a real component library (with styling)

These are the same components shipped in both flavours with identical Tailwind styling. Both columns include about 11.2 KB gzip of shared class-name helpers (`cn`, `class-variance-authority`), so the difference between the columns is the part that comes from the primitives. Sorted by UI SDK size, initial JS only.

| Component | UI SDK gzip | UI SDK brotli | Radix gzip | Radix brotli | Ratio (gzip) | `@ui-sdk/core` KB min | core share of min JS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| select | 69.7 | 61.9 | 40.2 | 35.9 | 1.7× | 132.0 | 71% |
| menubar | 65.0 | 57.9 | 40.9 | 36.3 | 1.6× | 118.2 | 68% |
| sheet | 63.9 | 57.0 | 23.9 | 21.3 | 2.7× | 124.6 | 72% |
| context-menu | 62.6 | 55.7 | 40.0 | 35.4 | 1.6× | 113.7 | 68% |
| dropdown-menu | 62.3 | 55.4 | 40.2 | 35.7 | 1.6× | 110.5 | 66% |
| navigation-menu | 52.7 | 47.1 | 22.4 | 19.9 | 2.4× | 90.6 | 65% |
| popover | 50.7 | 45.4 | 33.3 | 29.7 | 1.5× | 87.6 | 66% |
| tooltip | 49.9 | 44.6 | 28.8 | 25.7 | 1.7× | 86.7 | 67% |
| dialog | 48.0 | 43.1 | 23.8 | 21.2 | 2.0× | 79.2 | 63% |
| alert-dialog | 47.6 | 42.6 | 24.7 | 22.0 | 1.9× | 77.6 | 62% |
| hover-card | 46.6 | 41.7 | 27.3 | 24.4 | 1.7× | 77.9 | 64% |
| tabs | 35.8 | 32.3 | 17.2 | 15.3 | 2.1× | 50.1 | 54% |
| slider | 33.6 | 30.1 | 16.9 | 15.0 | 2.0× | 43.9 | 51% |
| radio-group | 33.3 | 30.0 | 19.3 | 17.1 | 1.7× | 42.9 | 50% |
| accordion | 31.7 | 28.4 | 17.4 | 15.4 | 1.8× | 38.7 | 48% |
| scroll-area | 31.5 | 28.2 | 17.1 | 15.1 | 1.8× | 41.2 | 51% |
| checkbox | 31.0 | 28.0 | 16.8 | 14.9 | 1.9× | 35.8 | 45% |
| switch | 26.8 | 24.0 | 14.4 | 12.8 | 1.9× | 27.8 | 41% |
| toggle | 26.8 | 24.1 | 13.6 | 12.1 | 2.0× | 26.0 | 39% |
| collapsible | 26.8 | 24.0 | 14.5 | 12.8 | 1.8× | 28.9 | 43% |
| input | 26.8 | 24.1 | 11.7 | 10.4 | 2.3× | 25.8 | 39% |
| button | 25.3 | 22.6 | 13.4 | 12.0 | 1.9× | 22.3 | 35% |
| label | 24.0 | 21.5 | 12.7 | 11.2 | 1.9× | 20.2 | 34% |
| progress | 24.5 | 22.0 | 13.8 | 12.3 | 1.8× | 20.6 | 34% |
| separator | 22.7 | 20.3 | 12.3 | 10.9 | 1.8× | 17.4 | 31% |

Some rows are left out because their Radix flavour isn't a pure Radix build: it either uses another library (toast uses sonner, drawer uses vaul, calendar uses react-day-picker, resizable uses react-resizable-panels, command uses cmdk) or still imports a UI SDK file (toggle-group, carousel).

Across the whole library, the 43 components that exist in both flavours come to **233.3 KB gzip** in the UI SDK flavour, 481 KB of it `@ui-sdk/core` minified. The Radix flavour comes to **185.5 KB gzip**, and even that still includes about 61 KB of `@ui-sdk/core` (minified) through the few Radix-flavour files that import UI SDK ones.

## Where the `@ui-sdk/core` bytes go

The esbuild metafile's `bytesInOutput` (minified, before compression), grouped by `dist/<area>/<folder>`. Primitive-only builds, initial JS:

| `@ui-sdk/core` area (KB min) | button | dialog | popover | menu | select |
| --- | ---: | ---: | ---: | ---: | ---: |
| `foundation/kernel` | 17.8 | 22.4 | 21.6 | 25.8 | 30.1 |
| `foundation/popups` | – | 31.2 | 35.3 | 27.4 | 26.2 |
| `foundation/platform` | 2.4 | 10.2 | 22.2 | 23.7 | 21.0 |
| `foundation/lists` | – | – | – | – | 26.0 |
| `components/<name>` | 1.3 | 6.8 | 2.1 | 25.8 | 19.7 |
| other (shortcuts, motion, text, focus, forms, …) | 0.7 | 9.4 | 7.3 | 13.3 | 13.9 |
| **total `@ui-sdk/core`** | **22.2** | **80.0** | **88.5** | **116.0** | **136.9** |

The `@ui-sdk/react` side adds 9–19 KB minified per primitive. The largest file is `use-primitive.js` at 7.7–9.8 KB.

The largest single files (KB min, primitive-only):

- **Dialog:** `foundation/popups/popup.js` 14.6, `@ui-sdk/react` `use-primitive.js` 9.7, `foundation/kernel/part.js` 8.0, `foundation/popups/modal.js` 4.5, `foundation/kernel/primitive.js` 3.5, `foundation/platform/layers.js` 3.2, `components/dialog/dialog-api.js` 3.1, `foundation/popups/create-popup.js` 3.0, `foundation/platform/platform.js` 2.8, `components/dialog/dialog-parts.js` 2.8, `foundation/motion/presence.js` 2.5, `foundation/text/accessible-name.js` 2.3.
- **Select:** `foundation/popups/popup.js` 13.5, `foundation/platform/position.js` 10.2, `use-primitive.js` 9.8, `foundation/lists/listbox-engine.js` 9.5, `components/select/select-api.js` 8.1, `foundation/kernel/part.js` 7.7, `components/select/select-parts.js` 7.3, `foundation/lists/listbox-parts.js` 4.5, `foundation/popups/modal.js` 4.4, `foundation/kernel/live.js` 3.4, `foundation/forms/form.js` 3.1.
- **Button:** `use-primitive.js` 7.7, `foundation/kernel/part.js` 7.5, `foundation/kernel/primitive.js` 3.5, `foundation/kernel/store.js` 2.2, `foundation/kernel/modality.js` 1.4. This roughly 12.8 KB gzip floor is the shared runtime that every primitive pays.

### Findings

These are stated as facts only where we checked them directly.

1. **Not a tree-shaking failure in the usual sense (checked).** `@ui-sdk/react` has `"sideEffects": false`, and `@ui-sdk/core` has `"sideEffects": ["*.css"]`. A side-effect-only `import "@ui-sdk/react/dialog"` bundles to 0 bytes. `@ui-sdk/react` imports core through subpaths (`@ui-sdk/core/renderer`, `@ui-sdk/core/dialog`, …), and `dist/` is unbundled ESM, one file per source module, so esbuild can drop whole files. The only root-barrel imports (`from "@ui-sdk/core"`) we found are in `menu.js` and `preferences.js` (`formatShortcut`).
2. **The production build uses the dev stub (checked).** The `#dev` import condition resolves to `dist/foundation/kernel/dev-stub.js` (49 bytes in output), so dev diagnostics aren't the cause.
3. **Positioning isn't the outlier (checked).** Dialog includes no positioning code. Popover and Select include `foundation/platform/position.js` (10.2 KB min), which is smaller than the `@floating-ui/core` + `@floating-ui/dom` that Radix brings (about 15 KB min).
4. **The overlay cost sits in one large closure (checked, with an inference).** `foundation/popups/popup.js` is 37.6 KB of source, and most of it is a single `createPopupLayer` function of about 900 lines. A bundler can't remove unused branches inside a closure, so every overlay primitive pays for every feature that function implements, such as caret restoration, return-focus chains, frame guards and layer stacking. *Guess:* splitting optional behaviours into modules that are opted into, for example passed in by the component that needs them, would let Dialog and Tooltip drop much of it.
5. **A shared runtime of about 18–30 KB minified (checked sizes, inferred cause).** `foundation/kernel` (part/primitive/store/controller/modality/live) is in every primitive, and Select pulls the most (30 KB). Together with `use-primitive.js` this is the 12.8 KB gzip floor seen for Button. *Guess:* this is the framework-agnostic primitive model (parts, stores, controllers) with a React adapter on top. Radix uses React state directly, so it pays nothing comparable, and for apps that use a single framework this layer is overhead.
6. **The sheet presentation is code-split (checked).** `foundation/popups/presentation.js` loads `sheet-presentation.js` (about 14 KB gzip) through `import()`. A bundler that doesn't split code, such as esbuild without `--splitting`, inlines it, and Dialog then grows from 36.0 to 49.6 KB gzip. Next.js, Vite and esbuild with `--splitting` keep it lazy. When presentation is `"auto"` on a coarse-pointer device it is prefetched at idle. That is intended, but it's worth knowing when measuring. Note also that esbuild emits the sheet chunk even when nothing that imports it survives tree-shaking (it does so for Button), but the chunk is never loaded.

### Questions for maintainers

- Is bundle size a goal for 0.1 stable? Is there a size budget, or a size-limit check in CI?
- Could the popup layer and kernel be split so that a simple modal Dialog or Tooltip doesn't carry list, caret or stacking features it doesn't use?
- Is there a recommended lighter path for apps that only need React, for example skipping the framework-agnostic store layer?

## Clean repro

Standalone. It contains no code from our library.

```sh
mkdir ui-sdk-size && cd ui-sdk-size
npm init -y >/dev/null
npm i -E @ui-sdk/react@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 radix-ui@1.6.1 react@19.2.7 react-dom@19.2.7 esbuild@0.28.1

# One entry per primitive
echo 'export * from "@ui-sdk/react/dialog";'                 > sdk-dialog.js
echo 'export { Dialog } from "radix-ui";'                    > radix-dialog.js
echo 'export * from "@ui-sdk/react/select";'                 > sdk-select.js
echo 'export { Select } from "radix-ui";'                    > radix-select.js
echo 'export * from "@ui-sdk/react/menu";'                   > sdk-menu.js
echo 'export { DropdownMenu, ContextMenu } from "radix-ui";' > radix-menu.js
echo 'export * from "@ui-sdk/react/button";'                 > sdk-button.js
echo 'export { Slot } from "radix-ui";'                      > radix-button.js

for f in sdk-*.js radix-*.js; do
  n="${f%.js}"
  npx esbuild "$f" --bundle --minify --format=esm --platform=browser --splitting \
    --outdir="out/$n" --external:react --external:react-dom '--external:react/*' \
    '--define:process.env.NODE_ENV="production"' --metafile="out/$n/meta.json" --log-level=warning
  node measure.mjs "out/$n/meta.json"
done
```

`measure.mjs` adds up the entry chunk and the chunks it imports statically, then compresses the result:

```js
// node measure.mjs out/<name>/meta.json
import { readFileSync } from "node:fs";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

const meta = JSON.parse(readFileSync(process.argv[2], "utf8"));
const entry = Object.keys(meta.outputs).find((k) => meta.outputs[k].entryPoint);
const initial = new Set();
const queue = [entry];
while (queue.length) {
  const key = queue.pop();
  if (initial.has(key)) continue;
  initial.add(key);
  for (const i of meta.outputs[key].imports)
    if (i.kind === "import-statement" && !i.external) queue.push(i.path);
}
const js = Buffer.concat([...initial].map((k) => readFileSync(k)));
const core = [...initial]
  .flatMap((k) => Object.entries(meta.outputs[k].inputs))
  .filter(([p]) => p.includes("@ui-sdk/core/"))
  .reduce((sum, [, i]) => sum + i.bytesInOutput, 0);
const kb = (n) => (n / 1024).toFixed(1);
const br = brotliCompressSync(js, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } });
console.log(`${entry}: min ${kb(js.length)} KB, gzip ${kb(gzipSync(js, { level: 9 }).length)} KB, brotli ${kb(br.length)} KB, @ui-sdk/core ${kb(core)} KB min`);
```

Output we get:

```
out/sdk-button/sdk-button.js: min 31.5 KB, gzip 12.8 KB, brotli 11.7 KB, @ui-sdk/core 22.2 KB min
out/sdk-dialog/sdk-dialog.js: min 95.2 KB, gzip 36.0 KB, brotli 32.6 KB, @ui-sdk/core 80.0 KB min
out/sdk-menu/sdk-menu.js: min 136.5 KB, gzip 50.3 KB, brotli 45.1 KB, @ui-sdk/core 116.0 KB min
out/sdk-select/sdk-select.js: min 157.4 KB, gzip 58.3 KB, brotli 51.8 KB, @ui-sdk/core 136.9 KB min
out/radix-button/radix-button.js: min 2.6 KB, gzip 1.2 KB, brotli 1.1 KB, @ui-sdk/core 0.0 KB min
out/radix-dialog/radix-dialog.js: min 33.8 KB, gzip 11.7 KB, brotli 10.6 KB, @ui-sdk/core 0.0 KB min
out/radix-menu/radix-menu.js: min 84.4 KB, gzip 28.1 KB, brotli 24.9 KB, @ui-sdk/core 0.0 KB min
out/radix-select/radix-select.js: min 76.6 KB, gzip 26.9 KB, brotli 24.0 KB, @ui-sdk/core 0.0 KB min
```

To see where the bytes go, open any `out/<name>/meta.json` in <https://esbuild.github.io/analyze/>.

Named imports such as `export { Dialog, DialogContent, DialogTrigger } from "@ui-sdk/react/dialog"` give nearly the same numbers as `export *`. Even `export { Dialog }` alone gives 92 KB minified for Dialog, so the cost is in what the root part reaches, not in the extra parts.
