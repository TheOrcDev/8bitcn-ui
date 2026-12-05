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
| Legacy | Keep the Radix version as `@8bitcn/legacy-<name>` for one release cycle (Q3 C). |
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

One git worktree and one branch per batch, cut from the integration branch:

```sh
cd ~/projects/8bitcn-ui
git fetch origin
git worktree add ../8bitcn-ui-<batch> -b feat/ui-sdk-<batch> origin/feat/ui-sdk
cd ../8bitcn-ui-<batch>
pnpm install          # pnpm only, never npm; also generates behaviors/index.ts
pnpm exec playwright install chromium
```

Wait until the integrator has merged the pilot (Phase 1) into `feat/ui-sdk`
before you start: it adds the compat adapter and the reference rebases you
copy from (`button`, `switch`, `dialog`, `select`, `audio-settings`).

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
- `lib/behaviors/*`, `scripts/*`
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
Select preview with only `placeholder="Theme"` needs `<Label>Theme</Label>`.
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
  "addDependencies": ["@ui-sdk/react@0.1.0-beta.24", "@ui-sdk/core@0.1.0-beta.24"],
  "removeRegistryDependencies": ["dialog"],
  "legacy": true
}
```

| Key | Effect |
| --- | --- |
| `item` | Registry name. Must match the file name. |
| `set` | Object merged over the item: `title`, `description`, `css`, `cssVars`, `meta`, … |
| `addDependencies` / `removeDependencies` | npm deps (`name@version`); an add replaces the same package's old version. |
| `addDevDependencies` | npm dev deps. |
| `addRegistryDependencies` / `removeRegistryDependencies` | shadcn registry deps, such as dropping the shadcn `"dialog"`. |
| `addFiles` / `removeFiles` | `{ path, type, target }` entries to add; paths to remove. |
| `legacy` | `true` creates `legacy-<name>` from the item as it is before the patch, pointing at `components/ui/8bit/legacy/<name>.tsx`. Components only. |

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
BEHAVIORS_ITEMS=<name> pnpm test:behaviors   # CI's check for your item (uses the build)
```

`pnpm test:behaviors` starts `pnpm start` itself. To run against `pnpm dev`
instead: `BEHAVIORS_BASE_URL=http://localhost:3000 BEHAVIORS_ITEMS=<name>
pnpm test:behaviors`. In the browser console, `window.__8bitcn.agent.snapshot()`
shows what the bridge sees, and `await window.__8bitcn.behaviors.run("<name>")`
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
