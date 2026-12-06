# UI SDK worker guide

How to rebase one 8bitcn item onto [UI SDK](https://ui-sdk.dev) and give it
behaviors, as a worker thread in a batch. Read this whole page before you
start, then `behaviors/README.md` for the behaviors file format.

The plan this implements: every 8bitcn component and block becomes drivable by
agents through UI SDK's agent bridge, and every docs page gets a ▶ Test button
that plays the item's behaviors live. Decisions that apply to your work:

| | Decision |
| --- | --- |
| Base | Rebase the 8bit wrappers on `@ui-sdk/react`: same file path, same exports, UI SDK replaces Radix underneath (Q2 A). |
| Props | Keep today's props through the compat adapter (`asChild`, `onOpenChange(open)`, same names). Minor version, no breaking call sites (Q3 A). |
| Legacy | Keep the Radix version for one release cycle (Q3 C). People install it as `@8bitcn/radix/<name>` ("Radix UI" in everything they see); `@8bitcn/legacy-<name>` is the old alias for the same item. |
| Static items | Value displays get read-only primitives; purely static items get a 1–2 behavior render check (Q4 A). |
| Behaviors | Live in `behaviors/`, never installed into user projects (Q5 A). |
| Third-party | Switch to the UI SDK equivalent where one exists (calendar, date-picker, carousel, toast, resizable, scroll-area, OTP). Wrap recharts, dnd-kit and the games in custom primitives (Q7 A). |

UI SDK is pinned at **`@ui-sdk/react` and `@ui-sdk/core` `0.1.0-beta.24`**
(exact). Its docs ship in the package; read them, not your memory:

- `node_modules/@ui-sdk/react/docs/components/<entry>.md`: one page per
  component (parts, data attributes, API reference).
- `node_modules/@ui-sdk/react/docs/agents.md`: the bridge, `act` steps,
  snapshot fields, the `agent` key.
- `node_modules/@ui-sdk/react/docs/styling-and-animation.md`: `data-*`
  attributes and the `ui-sdk` CSS layer.
- `node_modules/@ui-sdk/react/docs/custom-parts.md` and
  `node_modules/@ui-sdk/core/docs/core.md` (`definePrimitive`).

## 1. Set up your worktree

Ghostex starts you in a worktree of your batch branch,
`feat/ui-sdk-<batch>`, cut from `feat/ui-sdk` after the pilot (Phase 1)
landed. Don't create worktrees or branches yourself. In the worktree:

```sh
git log --oneline -1   # should be your batch branch, on top of the pilot
pnpm install           # pnpm only, never npm; also generates behaviors/index.ts
pnpm exec playwright install chromium
```

The pilot items are the reference rebases to copy from: `button`, `switch`,
`slider`, `dialog`, `select` and the `audio-settings` block, each with its
behaviors file and registry patch in `behaviors/`.

## 2. Which files you may touch

You own a closed set of files: only the items assigned to you.

| You own (per assigned item) | Path |
| --- | --- |
| The component or block | `components/ui/8bit/<name>.tsx` or `components/ui/8bit/blocks/<name>.tsx` |
| Its Radix copy (components only) | `components/ui/8bit/legacy/<name>.tsx` |
| Its custom primitive, if any | `components/ui/8bit/primitives/<name>.ts` |
| Its behaviors | `behaviors/<name>.behaviors.ts` |
| Its registry patch | `behaviors/<name>.registry.json` |
| Its docs page, **preview labels only** | `content/docs/components/<name>.mdx` or `content/docs/blocks/**/<name>.mdx` |
| Its existing unit tests | `components/ui/8bit/**/<name>.test.tsx` |

**Never edit these. They belong to the integrator** (ask in your report
instead):

- `registry.json` (write a patch file, see step 6)
- `package.json`, `pnpm-lock.yaml` (every dependency was added in Phase 0;
  if you need another one, ask)
- `components/component-preview.tsx`, `components/behaviors/*`
- `lib/behaviors/*`, `lib/behaviors-describe.ts`, `lib/webmcp-behavior-tools.ts`, `scripts/*`
- `components/behaviors-section.tsx`, `components/webmcp-tools.tsx`, `app/llms.txt/route.ts`
- `content/docs/agents.mdx` and `content/docs/migration-ui-sdk.mdx`: report your item's mapped and dropped props instead, and the integrator corrects its row
- `playwright.config.ts`, `test/behaviors.e2e.ts`, `.github/*`
- `behaviors/coverage-allowlist.json` (the integrator prunes it at merge)
- `app/globals.css`, `app/docs/layout.tsx`, `tsconfig.json`, `biome.jsonc`
- `components/ui/8bit/lib/compat.ts` and `components/ui/8bit/styles/retro.css`
  (shared by every item; report what you need changed)
- Another batch's items, even when your block uses them. If a block needs a
  fix in a component from another batch, report it.

Never create or stage anything named `hello-button`. Stage explicit paths
only, **never `git add -A` or `git add .`**.

## 3. Rebase the wrapper

For each component item:

1. **Keep the Radix version first** (components only, Q3 C): copy the current
   file unchanged to `components/ui/8bit/legacy/<name>.tsx`. Don't edit the
   copy. `tsconfig.json` excludes that folder, so its relative imports don't
   need to resolve.
2. **Read the UI SDK page** for the matching entry (table below).
3. **Swap the base.** Import parts from `@ui-sdk/react/<entry>` instead of
   `@/components/ui/<name>`. Keep:
   - the same file path and the same exported names and prop types;
   - every 8-bit class, variant and the pixel-border markup;
   - `import "./styles/retro.css"`.
4. **Move state selectors** from Radix to UI SDK attributes:
   `data-[state=open]:` → `data-open:`, `data-[state=checked]:` →
   `data-checked:`, `data-[state=on]:` → `data-pressed:`,
   `data-[disabled]:` → `data-disabled:`. Check the "Data Attributes" section
   of the entry's page for the exact names.
5. **Keep old props working** through `components/ui/8bit/lib/compat.ts`
   (from the pilot): `asChild` maps to UI SDK's `render`,
   `onOpenChange(open)` to `onOpenChange(open, details)`. Radix-only props
   (`forceMount`, `onPointerDownOutside`, …) map to the UI SDK equivalent or
   are dropped; list each one in your report for the migration notes.
6. **Add `"use client"`** when your wrapper uses hooks or passes callbacks.
   UI SDK's own modules already carry it.
7. **No portals.** UI SDK renders popups in place. Check that the popup still
   sits above the docs content (z-index) in the preview.
8. **Links**: the bridge can't see a plain `<a>` or `next/link`. Render links
   through `Button` with `render={<Link href="…" />}` when an agent should
   follow them.

### What the pilot learned

Read these before your first item; each cost the pilot time.

- **Inline the shadcn classes.** The rebased wrapper no longer imports
  `@/components/ui/<name>`: copy the shadcn part's classes into the wrapper
  (see `button.tsx`'s `baseButtonVariants`) so the registry item can drop the
  shadcn dependency.
- **Attribute names.** `data-[state=unchecked]:` becomes `data-unchecked:`
  (not `data-closed:`), `data-[placeholder]:` becomes `data-placeholder:`,
  `focus:bg-accent` on items becomes `data-highlighted:bg-accent`.
- **Defaults that differ.** UI SDK's `Button` defaults to `type="button"`;
  the 8bit `Button` keeps `type="submit"` like a native button. Check every
  default your Radix part had.
- **Values.** Radix Select used `""` for "nothing chosen", UI SDK uses
  `null`; Radix Slider took `[75]`, UI SDK takes `75`. Map both ways in the
  wrapper (`select.tsx`, `compat.ts`) so callers see the old shape.
- **Labels.** `<Label htmlFor={id}>` names a control only when `id` lands on
  the focusable element. It does for Switch and `SelectTrigger`; it doesn't
  for the Slider thumb (UI SDK's hidden input has its own id), so `slider.tsx`
  reads the label's text into `aria-label`. Always confirm the name in
  `agent.snapshot()`.
- **Popups.** UI SDK's `ui-sdk` layer resets popover margin, padding,
  border, background and size. Set them yourself on the content (`m-0`,
  `bg-card`, `p-6`, width). Position with `side`, `sideOffset` and
  `alignOffset` (Select uses 7 and -4 to land where Radix did). Measure with
  `getBoundingClientRect()` against the live site; don't eyeball it.
- **Enter and exit.** Use `data-starting-style:` / `data-ending-style:` with
  `transition-*`, not Radix's `animate-in` / `animate-out` classes.
- **SSR.** Dialog content renders on the server. Multi-line MDX text inside a
  part that renders `<p>` becomes `<p><p>` and a hydration warning: keep that
  text on one line.
- **jsdom has no `CSS.escape`.** Don't use it in components; Vitest renders
  them.
- **Patterns.** `checkPattern` knows listbox, menu, menubar, tabs,
  radio-group, toolbar, tree, dialog, alertdialog, disclosure, accordion,
  combobox, slider, switch and checkbox; there is no `button`. UI SDK's
  Select moves focus into the options (as Radix did), so check it as a
  `listbox` after `setOpen`, not as an APG `combobox`.
- **Refs.** A step's `ref` resolves to an exact label first, then a kind
  (`"dialog"`), then a word in a label. When a trigger and its popup share a
  label ("Open Dialog"), use an action only one of them has (`setOpen`) or
  the kind.
- **Values in state.** `setValue` takes an option's label ("Dark"); the
  snapshot reports the item's value (`"dark"`).
- **Preview titles.** A behavior without `previewTitle` runs in the page's
  first preview of the item. Add a small preview for states worth testing
  (the pilot added "Button states" with a disabled button and an `asChild`
  link). The e2e suite screenshots every preview, with or without behaviors.

### Item to UI SDK entry

| 8bitcn item | UI SDK entry | Agent actions |
| --- | --- | --- |
| accordion | `accordion` | setValue, open, close, toggle, openAll, closeAll |
| alert-dialog | `alert-dialog` | setOpen, press |
| avatar | `avatar` (read) | none |
| button | `button` | press |
| button-group | `toolbar` + buttons | press |
| calendar | `calendar` | setValue, setMonth, previous, next |
| carousel | `carousel` | setPage, next, previous, play, pause |
| checkbox | `checkbox` | setChecked |
| collapsible | `collapsible` | setOpen |
| combo-box | `combobox` | setQuery, setValue |
| command | `command` | setQuery, run, setValue |
| context-menu | `menu` with `MenuContextTrigger` | setOpen, press item |
| date-picker | `date-picker` | setOpen, setValue |
| dialog | `dialog` | setOpen |
| drawer | `drawer` | setOpen, setSnapPoint |
| dropdown-menu | `menu` | setOpen, press item |
| hover-card | `hover-card` | setOpen |
| input | `input` | setValue, clear |
| input-otp | `otp-input` (secret) | setValue, clear |
| label | `label` | none (names its control) |
| menubar | `menubar` | close, press |
| navigation-menu | `navigation-menu` | setValue, close |
| pagination | `pagination` | setPage, next, previous |
| popover | `popover` | setOpen |
| progress | `progress` (read) | none |
| radio-group | `radio` | setValue (closed list) |
| resizable | `resizable` | setLayout, collapse, expand |
| scroll-area | `scroll-area` | none |
| select | `select` | setOpen, setValue, clear, setQuery |
| separator | `separator` | none |
| sheet | `drawer` (side) | setOpen |
| slider | `slider` | setValue |
| switch | `switch` | setChecked |
| tabs | `tabs` | setValue |
| textarea | `textarea` | setValue, clear |
| toast | `toast` | pause |
| toggle | `toggle` | toggle, setValue |
| toggle-group | `segmented-control` (single) or `toolbar` of toggles (multiple) | setValue |
| tooltip | `tooltip` | setOpen |
| breadcrumb | none: crumbs become `Button render={<Link/>}` | press |
| health-bar, mana-bar, xp-bar, enemy-health-display | custom primitive on `progress` | setValue |
| card, badge, alert, skeleton, kbd, spinner, empty, item, table | none (static) | render check |
| chart | custom read-only primitive | highlight |

Confirm the actions against `agent.snapshot()` in the browser; the bridge's
list is the truth, not this table.

## 4. Custom primitives

Health bars, difficulty select, the mini-games and charts have no UI SDK
equivalent. Write `components/ui/8bit/primitives/<name>.ts` with
`definePrimitive` from `@ui-sdk/core`, render it with `createParts` or
`usePrimitive` + `usePart` from `@ui-sdk/react/primitive`, and give it an
`agent` key:

```ts
agent: { actions: ["setValue"], closed: true }
```

Declare custom state keys in `controlled` when an agent should read them
(otherwise the snapshot reads only `open`, `value`, `checked`). Route changes
through `createChange` so callbacks report `source: "agent"`. Unit-test each
primitive with `mount`, `checkPattern` and `checkServer` from
`@ui-sdk/core/testing` in a `*.test.ts` next to it (Vitest, jsdom).

## 5. Label the docs previews

The bridge finds components by accessible name. In your item's MDX, give
every previewed control a name: a `<Label>` or `aria-label`. For example, the
Select preview with only `placeholder="Theme"` got
`<Label htmlFor="select-theme">Theme</Label>` and
`<SelectTrigger id="select-theme">`.
Change nothing else in the MDX. The ▶ Test button appears on its own: no MDX
edit is needed for it.

## 6. Write the behaviors and the registry patch

Write `behaviors/<name>.behaviors.ts` following `behaviors/README.md`. Aim
for the behaviors the plan lists for your item: the happy path, one refusal,
and closing or resetting.

Then describe your `registry.json` change in `behaviors/<name>.registry.json`.
The integrator applies every patch with `pnpm registry:patch` in one commit
per batch. A rebased component's patch usually looks like this:

```json
{
  "item": "dialog",
  "addDependencies": [
    "@ui-sdk/react@0.1.0-beta.24",
    "@ui-sdk/core@0.1.0-beta.24",
    "class-variance-authority"
  ],
  "removeRegistryDependencies": ["dialog"],
  "addFiles": [
    {
      "path": "components/ui/8bit/lib/compat.ts",
      "type": "registry:lib",
      "target": "components/ui/8bit/lib/compat.ts"
    }
  ],
  "legacy": true
}
```

The per-item rule:

1. **Automatic, don't hand-write unless you want it explicit:**
   `pnpm registry:patch` adds `@ui-sdk/react` and `@ui-sdk/core` at the
   pinned version and the layer `css` (rule 5) to **every** item whose shipped
   files import UI SDK, and every 8bit file a shipped file imports,
   transitively: other 8bit components, `lib/*`, `primitives/*` and
   stylesheets (`styles/retro.css`), by `@/` alias or relative path, side-effect
   imports included (victory-screen ships `item.tsx`, which imports
   `./separator`). It also adds every npm package a shipped file imports that
   the item doesn't list yet (faq1 ships `accordion.tsx`, which imports
   `lucide-react`); `lib/registry-imports.test.ts` fails if a served item
   misses a package or a file. That includes items that only bundle a copy of a rebased
   file (combo-box ships `8bit/button.tsx`). A `legacy-<name>` patch that
   swaps a file for its `legacy/` copy (same `target`) is respected, and the
   layer `css` is dropped once no shipped file imports UI SDK. Legacy items
   whose Radix file imports another rebased 8bit file need a patch pointing
   at that file's `legacy/` copy too (see `legacy-health-bar` and
   `legacy-item`).
2. `addDependencies`: only to pin a version (`@tanstack/react-table@^8.21.3`);
   the script adds imported packages by name itself.
   `removeDependencies`: the `@radix-ui/*` (or `vaul`, `sonner`, `cmdk`,
   `embla-carousel-react`, `react-day-picker`, `react-resizable-panels`)
   packages the item no longer imports.
3. `removeRegistryDependencies`: the shadcn item the wrapper no longer
   imports (`"dialog"`). Keep ones still imported (8bit `card` and `label`
   wrap shadcn's until B4 and B1 rebase them).
4. Components with `components/ui/8bit/<name>.tsx`: `"legacy": true` (with the
   Radix copy in `components/ui/8bit/legacy/<name>.tsx`). Don't set `docs`:
   the script writes it from `docs/agent-guide/usage.json` (rule 6). Items
   without their own 8bit file (date-picker, combo-box, theme-selector,
   retro-mode-switcher, profile-card) and blocks get no legacy item.
5. **The layer `css`, automatic**: every UI SDK item gets
   `"css": { "@layer ui-sdk": {}, "@import \"@ui-sdk/core/layer.css\"": {} }`.
   The shadcn CLI writes the `@import` *below* `@import "tailwindcss"`, but it
   prepends `@layer ui-sdk;` to the file, which declares the layer before
   Tailwind's, so its popover reset still loses to your classes. Nobody adds
   the line by hand.
6. **Usage for agents, automatic**: `docs/agent-guide/usage.json` holds one
   short example and a few notes per component. `pnpm registry:patch` writes
   them as the header comment at the top of `components/ui/8bit/<name>.tsx`
   (with the import line and the other exports, read from the file), as the
   item's `docs` (printed after install), and ships
   `docs/agent-guide/AGENTS.md` as `components/ui/8bit/AGENTS.md` with every
   item that installs a headed file. Change a component's API, change its
   entry; `pnpm registry:patch --check` fails on a stale header.

| Key | Effect |
| --- | --- |
| `item` | Registry name. Must match the file name. |
| `set` | Object merged over the item: `title`, `description`, `css`, `cssVars`, `meta`, … |
| `addDependencies` / `removeDependencies` | npm deps (`name@version`); an add replaces the same package's old version. |
| `addDevDependencies` | npm dev deps. |
| `addRegistryDependencies` / `removeRegistryDependencies` | shadcn registry deps, such as dropping the shadcn `"dialog"`. |
| `addFiles` / `removeFiles` | `{ path, type, target }` entries to add; paths to remove. |
| `legacy` | `true` creates `legacy-<name>` from the item as it is before the patch, pointing at `components/ui/8bit/legacy/<name>.tsx`. Components only. |

### How the Radix UI version is served

`legacy-<name>` in `registry.json` is the Radix UI version. Nothing else to
write: the registry serves it two ways, built at request time by
`lib/package.ts`, so `pnpm registry:patch` can't undo either.

- `pnpm dlx shadcn@latest add @8bitcn/radix/<name>` fetches
  `/r/radix/<name>.json` through the default `@8bitcn` URL template, with no
  `components.json` setup. `@8bitcn/legacy-<name>` serves the same item.
- The served item says "Radix UI", not "legacy", and points the UI SDK
  item's `docs` sentence at `@8bitcn/radix/<name>`
  (`lib/registry-variants.ts`).
- It ships its own Radix shadcn parts at `components/ui/8bit/radix/<part>.tsx`
  and rewrites the Radix copy's `@/components/ui/<part>` (or `../<part>`)
  imports to them, with every file as `registry:file`
  (`lib/radix-item.ts`). Then every `@/` import becomes a relative path
  (`lib/style-safe-item.ts`, below), because the CLI doesn't map aliases in
  `registry:file` files. That keeps it working in shadcn's default Base UI
  style, where a plain `"dialog"` dependency installs Base UI's dialog and
  the CLI rewrites `asChild` into `render`. The parts are a snapshot of
  shadcn's `new-york-v4` style in `lib/radix-shadcn-parts.json`. If your
  Radix copy imports a shadcn part the snapshot lacks, run
  `node scripts/snapshot-radix-shadcn-parts.mjs`; `lib/radix-item.test.ts`
  fails until you do.
- The docs page's install block shows a "UI SDK | Radix UI" switch for the
  item on its own.

Every item is served through `lib/style-safe-item.ts` (Radix UI versions
after the step above), so it installs in shadcn's default Base UI style and
with any import alias:

- Imports between the item's own files become relative, matched by `path` or
  `target` (the CLI otherwise resolves `@/…/primitives/sidebar` to a
  same-named `blocks/sidebar.tsx`).
- A file that passes `asChild` only to 8bit, UI SDK or shipped components is
  served as `registry:file`, so the CLI doesn't rewrite it into Base UI's
  `render`. Passing `asChild` to a shadcn part the item installs through
  `registryDependencies` (`@/components/ui/sidebar`) is fine: the CLI adapts
  it to the project's style. Don't mix both kinds of `asChild` in one file
  (`lib/style-safe-item.test.ts` fails if you do).
- The CLI maps `@/` to the project's aliases only in the files it transforms,
  never in `registry:file` files. So every other `@/` import in a
  `registry:file` file becomes relative too, assuming the default layout:
  `@/lib/utils` from `components/ui/8bit/dialog.tsx` becomes
  `../../../lib/utils`. Transformed files keep `@/lib/utils`, which the CLI
  maps to the project's `utils` alias.
- Never ship a shadcn part (`components/ui/<name>.tsx`) that the item also
  lists in `registryDependencies`: it overwrites the project's own part, in
  the wrong style.

Check your patch locally without committing the result:

```sh
pnpm registry:patch <name> && git diff registry.json && git checkout registry.json
```

## 7. Verify

Run all of these before you report:

```sh
pnpm check                        # Ultracite (Biome); pnpm fix to auto-fix
pnpm test                         # Vitest; also validates every behaviors file
pnpm dev                          # open the docs page, press ▶ Test, watch it pass
pnpm build                        # must pass
PORT=<your port> BEHAVIORS_ITEMS=<name> pnpm test:behaviors   # CI's check (uses the build)
```

`pnpm test:behaviors` starts `pnpm start` itself on `PORT` (default 3000). Other worktrees run servers on this machine, so always pick your own `PORT` (for example 3200 + your batch number). If the port is busy, the run fails instead of testing someone else's server; `BEHAVIORS_REUSE_SERVER=1` reuses a server you started yourself. To run against `pnpm dev`
instead: `BEHAVIORS_BASE_URL=http://localhost:3000 BEHAVIORS_ITEMS=<name>
pnpm test:behaviors`. In the browser console, `await window.__8bitcn.agent.snapshot()`
shows what the bridge sees (the docs load it on first use), and `await window.__8bitcn.behaviors.run("<name>")`
returns the results JSON.

Screenshots: the suite writes missing baselines to `test/__screenshots__/`.
Don't commit them from your machine; Linux baselines come from CI.

Compare the preview with the live site (or `main`) before and after your
rebase in light and dark mode, and attach screenshots to your report.

## 8. Commit and report

- Commit per item with explicit paths and a conventional message, for
  example `feat(ui-sdk): rebase dialog on @ui-sdk/react with behaviors`.
- Push your batch branch (`feat/ui-sdk-<batch>`). Don't open a pull request
  into `main` and don't merge; the integrator merges batch branches into
  `feat/ui-sdk`.
- In your report, list per item: the behaviors and whether they pass, the
  props you mapped or dropped (for the migration notes), anything you need from
  integrator-owned files, and screenshots.
