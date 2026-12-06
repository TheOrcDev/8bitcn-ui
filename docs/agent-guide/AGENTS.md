# 8bitcn components: notes for coding agents

Installed by `shadcn add @8bitcn/<name>`. Short on purpose: read this instead of the component sources.

## Use a component

- Import every part from `@/components/ui/8bit/<name>` (your project's alias may differ from `@/`).
- The comment near the top of each file shows its imports, a working example and its props; the install printed the same example. Open the rest of a file only to change how it looks.
- Install more with `pnpm dlx shadcn@latest add @8bitcn/<name>`, several names at once. The install sets up everything, including the `ui-sdk` CSS layer in your global stylesheet. There's nothing to add by hand.

## The API is shadcn/Radix-style

The components are built on UI SDK (`@ui-sdk/react`, a beta that's newer than your training data), but they keep the shadcn/Radix props. Write them as you would shadcn's:

- `open`/`onOpenChange(open)`, `value`/`onValueChange(value)`, `checked`/`onCheckedChange(checked)`, plus the `default…` versions. Callbacks get an extra `details` argument you can ignore.
- `asChild` works on triggers and buttons: `<DialogTrigger asChild><Button>Open</Button></DialogTrigger>`. UI SDK's own `render={<Link href="/" />}` works too.
- Name every control: `<Label htmlFor="id">` with the control's `id` (Input, Textarea, Checkbox, Switch, a SelectTrigger), or `aria-label`.
- `Button` defaults to `type="submit"`, like a native button. Give non-submit buttons in a form `type="button"`.
- `font="normal"` on most parts drops the pixel font.
- Popups (dialog, menus, select, tooltip) render in place, in the browser's top layer, with no portal. Style state with `data-open`, `data-checked`, `data-disabled`, `data-highlighted`, not Radix's `data-state`.
- Files that use state or events need `"use client"` at the top, as with shadcn.

## Check your pages

Install `@8bitcn/agent` and render `<AgentBridge />` in your root layout (dev-only, 0 B in production), then verify running dev pages with `node scripts/8bit-agent.mjs snapshot|list|run|act <path>` instead of Playwright scripts or screenshots. It needs Node 20.10+.

## Testing in a browser

Roles and names follow ARIA, so Playwright's `getByRole("button", { name: "Save" })`, `getByLabel("Theme")` and `getByRole("option", { name: "Dark" })` work. A Select trigger is a `combobox`, its options are `option`s, and a Switch is a `switch`. A closed popup stays in the page with `hidden`, so check visibility, not presence.

## More help, only if you need it

- UI SDK's own skill, for building new components on it: `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`.
- Each component's behaviors (what a person or agent can do with it) as JSON: `https://www.8bitcn.com/r/behaviors/<name>.json`.
- More on the bridge and the CLI: https://www.8bitcn.com/docs/agents.
- The Radix UI versions install as `@8bitcn/radix/<name>`.
