# Behaviors

Every 8bitcn registry item declares what a person (or an agent) can do with it
in `behaviors/<item>.behaviors.ts`. The same file drives three things:

- **The ▶ Test button** on the item's docs page, which plays the behaviors live
  on the real preview, step by step, with pass or fail per behavior.
- **CI**: `test/behaviors.e2e.ts` opens the built docs and runs the same
  behaviors through `window.__8bitcn.behaviors.run(name)`.
- **Agent-first docs** later (Phase 4): published as `/r/behaviors/<item>.json`.

Behaviors never ship into user projects. They live in this folder, not next to
the component.

## The shape of a file

```ts
// behaviors/switch.behaviors.ts
import { defineBehaviors } from "@/lib/behaviors/define";

export default defineBehaviors({
  item: "switch", // registry name, must match the file name
  behaviors: [
    {
      id: "turn-on", // kebab-case, unique in the file
      title: "Turn on Airplane mode", // shown in the player
      intent: "Enable the setting", // one line for agents
      steps: [{ ref: "Airplane mode", action: "setChecked", args: [true] }],
      expect: [{ ref: "Airplane mode", state: { checked: true } }],
    },
  ],
});
```

`defineBehaviors` validates the file when it loads, so a mistake fails
`pnpm test` (see `lib/behaviors/behavior-files.test.ts`) before it reaches the
player.

### Steps

Steps are exactly UI SDK `act()` steps: `{ ref, action, args }`, nothing else.
An outside agent can replay them as written. See
`node_modules/@ui-sdk/react/docs/agents.md` (sections "act" and "How a Step
Finds Its Component").

- `ref` is a label (`"Theme"`), a kind (`"slider"`), a place and a label
  (`"dialog > Name"`, `"Email > Weekly digest"`), or a button's text for
  `press` (`"Open Dialog"`). Labels match whole words, ignoring case and
  accents.
- `action` is one the component lists in `agent.snapshot()`:
  `press`, `setValue`, `setChecked`, `setOpen`, `clear`, `toggle`, `next`, …
  The built-in `expect` action checks a value without changing it.
- `args` is always a list: `args: [true]`, `args: ["Dark"]`.

The runner sends steps one at a time and first rewrites each label to the
concrete ref (`c7`) **inside this preview**, so two previews on one page that
both have a "Theme" select never clash. Names it can't pin down (a button's
text, a field behind a closed tab) go to the bridge as written. A label that
names two components in the preview that both take the step's action fails
the behavior: use a more specific ref (`"dialog > Name"`) instead. One tie is
settled for you: a `press` with an argument (an item) skips plain buttons, so
`"Customize Columns"` with `args: ["status"]` reaches the menu, not its trigger.

Behaviors run in order and share state: behavior 3 starts where behavior 2
left off. The player remounts the preview before each full run, so every run
must pass again without a reload. State that lives outside the preview (a toast
region, a page-wide setting) survives that remount: have the demo own it, as
`components/examples/toast.tsx` owns its `Toaster`, or put it back as it was.

### Expectations

Checked after the steps. The runner polls for up to 1.5 s, so popups that
animate and parents that commit late still pass.

| Expectation | Passes when |
| --- | --- |
| `{ ref, state: { open: true } }` | The snapshot entry contains these keys and values (subset match; strings ignore case). Add `component: "dialog"` to pick between a trigger and its popup. |
| `{ ref, absent: true }` | Nothing in the preview has that name any more (a closed popup that unmounts). |
| `{ ref, refused: "No item \"Sepia\"" }` | The step on `ref` failed and the bridge's error contains this text. A refusal from a different component fails it. Use it to prove bounds and closed lists. |
| `{ change: { key: "value", ref: "Theme", value: "dark", source: "agent" } }` | A change with these fields was reported through `subscribe()` while the steps ran. |
| `{ dom: { selector, role, name, text, count } }` | The preview's DOM has at least `count` (default 1, never less) matching elements. For static items. |

### Inputs and placeholders

```ts
inputs: { name: { type: "string", default: "Hyrule" } },
steps: [{ ref: "dialog > Name", action: "setValue", args: ["{{name}}"] }],
expect: [{ ref: "dialog > Name", state: { value: "{{name}}" } }],
```

A string that is exactly `"{{name}}"` becomes the typed input value (a number
stays a number). Every placeholder needs a declared input.

### Flags

- `needsPerson: true`: the target carries `data-agent-confirm`. The player
  shows "needs a person" and skips it; CI skips it too.
- `ciOnly: true` with `pattern: { name: "dialog", ref: "Edit profile" }`: runs
  `checkPattern` from `@ui-sdk/core/testing` (ARIA roles and keyboard) in CI
  only. Hidden in the player. Patterns: listbox, menu, menubar, tabs,
  radio-group, toolbar, tree, dialog, alertdialog, disclosure, accordion,
  combobox, slider, switch, checkbox.
- `previewTitle: "Button variants"`: run in that preview instead of the first
  preview with this item's name. A docs page often has several previews with
  the same `name` (button has four). Without `previewTitle`, a behavior runs in
  the first one.
- Spec-level `preview: "other-name"`: when the docs previews use a `name`
  different from the registry item. Rare.

## Static items (decision Q4)

Items with no interactions (card, badge, alert, skeleton, kbd, …) get a 1–2
behavior render check with `steps: []` and a `dom` expectation. Value displays
(progress, HUD bars, avatar) expose a read-only primitive instead and use
`state` expectations. `badge.behaviors.ts` is the reference render check.

## Writing good behaviors

- One behavior is one thing a user does: "Choose Dark", not "Test select".
- Cover the happy path, one refusal (unknown item, out of range, disabled),
  and closing or resetting.
- Name previews so agents can find them. If the docs preview's control has no
  label, add a `<Label>` or `aria-label` in the MDX. The bridge finds
  components by accessible name.
- Never expect a secret value (OTP, password). It reads `"[redacted]"`. Expect
  the filled state or the app's result instead.
- Keep `title` short enough for one line in the player.

## Run them

```sh
pnpm dev                                    # then press ▶ Test on the docs page
pnpm test                                   # validates every behaviors file
pnpm build && PORT=3201 BEHAVIORS_ITEMS=switch pnpm test:behaviors   # CI's check, one item, on your own port
BEHAVIORS_BASE_URL=http://localhost:3000 BEHAVIORS_ITEMS=switch pnpm test:behaviors  # against pnpm dev
```

In the browser console on a docs page:

```js
await window.__8bitcn.behaviors.list()
await window.__8bitcn.behaviors.run("switch")             // first preview
await window.__8bitcn.behaviors.run("button", { title: "Button variants" })
await window.__8bitcn.behaviors.run("dialog", { instant: false, visual: true }) // watch it, like ▶ Test
await window.__8bitcn.agent.snapshot()                     // what the bridge sees (it loads on first use)
```

`run()` options: `index` or `title` pick the preview; `only` limits it to some
behavior ids; `includeCiOnly` adds the `ciOnly` checks; `step` pauses after
each behavior; `instant` (default `true` for `run()`) drops the delays and the
typing.

`visual` acts each step out the way a person would: the preview scrolls to the
control, a pixel pointer moves onto it, the dashed ring marks it, and the
control shows its own pressed, hover and focus looks. Typing appears a few
characters at a time, and the running row is highlighted. Typing ends where the
instant step does: when the full value is refused (too long, say), the field
goes back to what it held. The ring never lands on a hidden copy of a control
or on a link a block happens to hold: a step that names an item ("Is it
styled?") points at that item, a game step at the part it names ("Move left"),
and a step whose component only appears once it runs (a tooltip, a field
behind a closed tab) is pointed at as soon as it shows. It defaults to on for
the ▶ Test button and Replay and off for `instant` runs, so `run()` and CI stay
fast and their screenshots never include a pointer or a pressed look. With
reduced motion, the ring and the control's looks stay, the scroll jumps instead
of gliding, and there is no pointer.

How the looks work: while a step runs, the player copies the page's `:active`,
`:hover` and `:focus-visible` rules into a temporary stylesheet keyed to data
attributes on the control, and removes them when the run ends. The control's
real styles show without any synthetic pointer events, so nothing the
behaviors check is affected. The code is in `lib/behaviors/visuals.ts` (planning
and rule copying) and `components/behaviors/step-visuals.tsx` (pointer and
overlay).

## Files in this folder

| File | Owner | Purpose |
| --- | --- | --- |
| `<item>.behaviors.ts` | The worker for that item | The behaviors. |
| `<item>.registry.json` | The worker for that item | The item's `registry.json` change, applied by the integrator. See `docs/ui-sdk-worker-guide.md`. |
| `coverage-allowlist.json` | Integrator | Items without behaviors yet. It only shrinks; the integrator prunes it when a batch merges (`pnpm behaviors:coverage --strict`). |
| `index.ts` | Generated, git-ignored | Name → lazy import map. Rebuilt by `pnpm dev`, `pnpm build`, `pnpm test` and `pnpm install`. |
