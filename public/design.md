---
name: 8bitcn-design
description: "Design and build retro 8-bit interfaces with 8bitcn/ui: pixel borders and shadows, the Press Start 2P type, theme tokens and dark mode, stepped motion, and the conventions for wrapping UI SDK and shadcn primitives and shipping them through the @8bitcn registry. Use when adding, changing, or composing 8bitcn components and blocks, or when making an app look like it belongs next to them."
metadata:
  version: "1.0.0"
  source: "https://github.com/TheOrcDev/8bitcn-ui"
---

# Design like 8bitcn

This file is for people and coding agents who build with 8bitcn/ui, or who build 8bitcn/ui itself. It says what the 8-bit look is made of, why it is made that way, and which conventions keep a new component or page consistent with the rest. Every rule here comes from code in the repository; where a rule names a file, that file is the reference.

Read it before you add a component, write a block, or style an app with 8bitcn. If you only need to use a component, the comment at the top of each `components/ui/8bit/<name>.tsx` and `components/ui/8bit/AGENTS.md` are shorter.

Related: [llms.txt](https://8bitcn.com/llms.txt) · [Agents guide](https://8bitcn.com/docs/agents) · [Components](https://8bitcn.com/docs/components) · [Themes](https://8bitcn.com/themes)

## Priorities

When rules compete, protect them in this order:

1. The component still works: keyboard, focus, labels, roles, and the shadcn/Radix-style props people already write.
2. It comes from the theme: colors are semantic tokens, so every theme and dark mode keep working.
3. It reads as 8-bit: square corners, hard pixel edges, the pixel font where it helps.
4. It stays small: wrap an existing primitive instead of building a new one, and ship only what the item needs.

## Principles

- **Square, hard, and flat.** Nothing is rounded, blurred, or graded. Depth comes from offset blocks of solid color, the way an 8-bit sprite fakes a bevel. `--radius` is `0rem` and the components add `rounded-none` on top.
- **One pixel is 6px.** Borders, corner steps, and shadow strips are all multiples of a 6px block (`1.5` in Tailwind units, or `border-6`). Using the same block everywhere is what makes separate components look like one tileset.
- **Wrap, don't fork.** An 8bitcn component is the UI SDK (or shadcn/Radix) primitive plus a pixel skin. Behavior, ARIA, and props come from the primitive; 8bitcn only adds looks.
- **Decoration is invisible to everything but the eye.** Pixel edges are `aria-hidden` and `pointer-events-none`. A screen reader, a test, or an agent sees a normal button.
- **Playful, still usable.** Copy and structure can feel like a game (quests, inventory, save slots, HP), but the interface has to work in a real product.
- **Tokens, not hex.** A component never names a color. It names a role (`foreground`, `card`, `ring`), and the theme decides what that role looks like.

## Pixel borders and shadows

There are three ways to draw a pixel edge in the codebase. All three leave the four corners empty, which is what reads as "pixel art" rather than "a box with a border".

### 1. Border plus an offset overlay (cards, inputs, dialogs, popovers)

Used by `card.tsx`, `input.tsx`, `textarea.tsx`, `dialog.tsx`, `select.tsx` and most surfaces. The wrapper gets a 6px top and bottom border. An absolutely positioned overlay draws the 6px left and right borders, pulled 6px outside the box with negative margins. The two pairs never meet, so each corner is a missing 6px square.

```tsx
<div className="relative border-y-6 border-foreground dark:border-ring">
  {/* content */}
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 -mx-1.5 border-x-6 border-foreground dark:border-ring"
  />
</div>
```

### 2. Hard box-shadows (the navigation menu viewport)

`navigation-menu.tsx` draws the same notched outline with four zero-blur shadows, each offset 6px in one direction. A shadow is a copy of the box, so the one moved right shows only as a 6px band on the right side, and none of the four covers a corner. Use this when the element can't hold an extra child.

```tsx
<div className="shadow-[6px_0px_0px_0px_var(--foreground),-6px_0px_0px_0px_var(--foreground),0px_-6px_0px_0px_var(--foreground),0px_6px_0px_0px_var(--foreground)] dark:shadow-[6px_0px_0px_0px_var(--ring),-6px_0px_0px_0px_var(--ring),0px_-6px_0px_0px_var(--ring),0px_6px_0px_0px_var(--ring)]" />
```

Keep the blur and spread at `0px`. A soft shadow is the opposite of this look.

### 3. Positioned blocks (buttons)

`button.tsx` builds its outline from spans so it can step the corners and add a bevel:

- Four `size-1.5` squares sit inside the corners.
- Top and bottom edges are two half-width bars each at `-top-1.5` and `-bottom-1.5`, inset `1.5` from the corners.
- Side edges sit at `-left-1.5` and `-right-1.5`, `h-[calc(100%-12px)]` tall, so they stop one block short of the top and bottom.
- The shadow is `bg-foreground/20`: a full-width 6px strip inside the top and bottom edges, plus a 12px (`w-3`) stub under the top-left and above the bottom-right. That stair-step is the bevel.

The outline is skipped for `ghost`, `link`, and `icon` buttons; `outline` keeps the outline but drops the shadow. Icon buttons use a smaller version with 5px edges on mobile (`h-[5px] md:h-1.5`).

### Rules for edges

- Edges are `bg-foreground` or `border-foreground` in light mode and `ring` in dark mode (`dark:bg-ring`, `dark:border-ring`), so the outline softens on a dark background instead of glowing.
- Edges sit outside the element's box. Leave at least 6px around bordered controls, and don't put them inside an `overflow-hidden` parent that would clip the outline.
- Every decorative element gets `aria-hidden="true"` and `pointer-events-none`.

## Typography

- **The pixel font is Press Start 2P**, set by the `.retro` class in `components/ui/8bit/styles/retro.css` with `line-height: 1.5` and `letter-spacing: 0.5px`. Every 8bit component imports that stylesheet.
- **It is on by default and opt-out per part.** Components take `font="retro"` (default) or `font="normal"`. On compound components such as Card, `font` is not inherited: pass it to each part you want to change.
- **Everything else is Geist.** The site loads Geist Sans and Geist Mono as `--font-sans` and `--font-mono` for docs prose, code, and chrome. Some themes set `--font-sans` to Press Start 2P to make a whole app pixel.
- **The pixel font renders large.** Descriptions and helper text default to `text-xs`; small labels in blocks go down to `text-[10px]`. Use the pixel font for titles, buttons, labels, and short game copy. For long reading, drop to `font="normal"`.
- **Use size, not weight.** Press Start 2P has a single weight, so bold is synthesized by the browser. Build hierarchy from size, color, and spacing first.
- **Pixel images stay sharp.** Put `.pixelated` (`image-rendering: pixelated`) on sprites and pixel art, and render them with `next/image`.

## Color, themes, and dark mode

- **Tokens.** Colors are the shadcn semantic tokens in OKLCH: `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1` to `chart-5`, and `sidebar-*`. They are defined in `:root`, redefined under `.dark`, and mapped to Tailwind colors in `@theme inline` (`app/globals.css`).
- **The default theme is grayscale.** Light is near-white on near-black; dark flips it. Color comes from a theme, not from components.
- **Themes.** `lib/themes.ts` holds 21 themes, from `default`, `gameboy`, `nintendo` and `sega` to `dungeon-torch`, `lava-core` and `ancient-runes`. Each is a `:root` and `.dark` block of the same tokens. In an app, copy a theme from [/themes](https://8bitcn.com/themes) into your global CSS. On the site, `ActiveThemeProvider` puts a `theme-<name>` class on `<html>` and `<body>`.
- **Dark mode.** `next-themes` with `attribute="class"` toggles `.dark` on the root, and Tailwind's `dark:` variant is `@custom-variant dark (&:is(.dark *))`. Components only add `dark:` classes where the token mapping isn't enough, mainly pixel edges (`dark:border-ring`) and input fills (`dark:bg-input/30`).
- **Meaning needs more than color.** `destructive` marks danger, but a destructive control also says what it does in its label.

## Spacing and layout

- Tailwind's 4px scale for layout, the 6px block for anything pixel: `1.5` for positions and sizes, `border-6` for borders, `w-3` for shadow stubs.
- Give bordered components room. The outline adds 6px on each side, so a gap of `gap-4` or more between bordered controls keeps edges from touching.
- Square everything: no `rounded-*` except `rounded-none`.
- Content pages on the site sit in a `max-w-[1400px]` column.

## Motion

- **Press, don't float.** Buttons move down on press with `active:translate-y-1 transition-transform`. Nothing lifts on hover.
- **Steps, not easing, for pixel animation.** Loops use stepped timing: `pixel-nudge-right` runs `900ms steps(2, end)` and blinking text uses `step-end`. A smooth tween on pixel art looks like video, not a sprite.
- **Animate `transform` and `opacity` only.** Popups fade and scale over 200ms using UI SDK's `data-starting-style` and `data-ending-style`.
- **Respect reduced motion.** Low health and mana pulse with `motion-safe:animate-pulse`, toasts fall back to `motion-reduce:transition-opacity`, and `pixel-nudge-right` stops under `prefers-reduced-motion: reduce`. Any new loop does the same.

## Components

### Wrap the primitive

8bitcn components are built on [UI SDK](https://ui-sdk.dev) (`@ui-sdk/react`) by default; deprecated Radix versions live in `components/ui/8bit/legacy/` and install as `@8bitcn/radix/<name>` (scheduled for removal in the release after next). Either way, the 8bit file wraps a primitive and adds the skin:

- Import the primitive under an alias (`Button as UiButton`, `Card as ShadcnCard`).
- Add `rounded-none`, the `.retro` class unless `font="normal"`, and the pixel edges.
- Spread the caller's props onto the primitive, and merge `className` with `cn()`.
- Import `@/components/ui/8bit/styles/retro.css`.
- Use `ref` as a prop (React 19), not `forwardRef`.

### Keep the shadcn API

People and agents write 8bitcn the way they write shadcn, so every component keeps those props: `open`/`onOpenChange`, `value`/`onValueChange`, `checked`/`onCheckedChange`, their `default…` versions, and `asChild` on buttons and triggers. UI SDK's own `render={<Link />}` works too. Style state with UI SDK's `data-open`, `data-checked`, `data-disabled` and `data-highlighted`, not Radix's `data-state`. `Button` defaults to `type="submit"` like a native button.

### Variants

Variants are `class-variance-authority` objects exported next to the component (`buttonVariants`, `cardVariants`, `inputVariants`). Keep the shadcn variant names (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`; sizes `default`, `sm`, `lg`, `icon`) and add a `font: { normal, retro }` variant. Game components add their own, such as `variant: "retro"` for the 20-segment Progress, HealthBar and ManaBar.

### Icons

Use the pixel icons in `@/components/ui/8bit/icons` (`HomeIcon`, `SearchIcon`, …: square SVG cells, `currentColor`, a `size` prop). Blocks never import Lucide, Phosphor, Heroicons, or emoji.

### The registry

- **Install.** `pnpm dlx shadcn@latest add @8bitcn/<name>` from `https://8bitcn.com/r/{name}.json`. Add `radix/` for the deprecated Radix version (stays for one release cycle, removed in the release after next). Blocks are UI SDK only.
- **Edit `registry.json` directly.** An item lists every 8bit file, `lib/` or `primitives/` file and stylesheet its files import, every package they import, and, when a file imports UI SDK, `@ui-sdk/react` and `@ui-sdk/core` at the repo's version plus the `ui-sdk` layer `css`. A Radix copy in `legacy/` is its own `legacy-<name>` item. `pnpm test` fails when an item misses one.
- **Usage headers are added when the registry serves a component.** The comment at the top of each installed component comes from `docs/agent-guide/usage.json`, and the item's registry `docs` repeats its example on one line. Edit the JSON and the `docs` together; `pnpm test` fails when they disagree. Don't write the comment into the component file.
- **Behaviors.** `behaviors/<name>.behaviors.ts` lists what a person can do with the item as UI SDK `act()` steps plus expected results. It drives the docs Test button, CI, and the published `/r/behaviors/<name>.json` for agents. `pnpm test` validates it.
- **Docs.** Each item has a page in `content/docs/components/<name>.mdx` or `content/docs/blocks/`.

## Accessibility

- Name every control: `<Label htmlFor>` with the control's `id`, or `aria-label`. A Select trigger takes the `id`.
- Keep the primitive's roles and keyboard handling. The 8bit layer never replaces a `<button>` with a `<div>`.
- Keep focus visible. The base classes carry `focus-visible:ring-[3px] focus-visible:ring-ring/50`; don't remove them.
- Game meters are `role="progressbar"` with a name (HealthBar is "Health"). Pass a clear one when you have several.
- Decoration is `aria-hidden` and ignores the pointer.
- Respect `prefers-reduced-motion` (see Motion).
- Copy has no emoji. It is read aloud literally.
- A control whose action can't be undone carries `data-agent-confirm` with what it does (the save-slots block's delete button does), so an agent asks a person instead of acting.

## Do and don't

### Wrap and style through props

```tsx
import Link from "next/link";
import { Button } from "@/components/ui/8bit/button";

export function MainMenu() {
  return (
    <nav className="flex flex-col gap-4">
      <Button asChild>
        <Link href="/play">Start game</Link>
      </Button>
      <Button type="button" variant="outline">
        Options
      </Button>
    </nav>
  );
}
```

Don't rebuild a component from a raw element to change one detail. `<button className="rounded-lg shadow-md">` loses the pixel edges, the focus ring, and the shared variants.

### Use tokens for every color

```tsx
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/8bit/card";

export function Inventory() {
  return (
    <Card className="bg-card text-card-foreground">
      <CardHeader>
        <CardTitle>Inventory</CardTitle>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">
        3 potions, 1 rusty key
      </CardContent>
    </Card>
  );
}
```

Don't write `bg-[#1d1d1d]`, `border-black`, or `text-white`. They break every theme and dark mode.

### Label every control

```tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/8bit/input";
import { Label } from "@/components/ui/8bit/label";
import { Switch } from "@/components/ui/8bit/switch";

export function PlayerSettings() {
  const [name, setName] = useState("");
  const [music, setMusic] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <Label htmlFor="player-name">Player name</Label>
      <Input
        id="player-name"
        onChange={(event) => setName(event.target.value)}
        placeholder="Player One"
        value={name}
      />
      <div className="flex items-center gap-4">
        <Switch checked={music} id="music" onCheckedChange={setMusic} />
        <Label htmlFor="music">Music</Label>
      </div>
    </div>
  );
}
```

Don't use placeholder text as the only label.

### Keep the pixel font for short text

```tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/8bit/card";

export function PatchNotes() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Patch 1.2</CardTitle>
        <CardDescription className="text-xs">Balance changes</CardDescription>
      </CardHeader>
      <CardContent font="normal">
        Dragons now drop twice as much gold, and the forest boss has a second phase.
      </CardContent>
    </Card>
  );
}
```

Don't set paragraphs in Press Start 2P at body size. It becomes hard to read and overflows its container.

### Draw new edges with the 6px block

```tsx
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export function PixelPanel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("relative border-y-6 border-foreground bg-card p-4 dark:border-ring", className)}>
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -mx-1.5 border-x-6 border-foreground dark:border-ring"
      />
    </div>
  );
}
```

Don't use `border-2`, `rounded-*`, or blurred shadows for a pixel edge. Don't forget `aria-hidden` on the overlay.

### Show game state with game components

```tsx
import HealthBar from "@/components/ui/8bit/health-bar";
import ManaBar from "@/components/ui/8bit/mana-bar";

export function PlayerStatus({ hp, mp }: { hp: number; mp: number }) {
  return (
    <div className="flex flex-col gap-2">
      <HealthBar max={100} value={hp} variant="retro" />
      <ManaBar max={100} value={mp} variant="retro" />
    </div>
  );
}
```

Don't hand-roll a meter from colored divs: it has no `progressbar` role, no name, and no low-value pulse.

## Before you ship

- Light and dark both look right, and at least one colored theme does too.
- Every corner is square and every edge is a multiple of 6px.
- No hex colors, no `rounded-*`, no soft shadows, no Lucide or emoji in blocks.
- Every control has a name, focus is visible, and decoration is `aria-hidden`.
- Loops use stepped timing and stop under reduced motion.
- Registry changes are in `registry.json`, and `pnpm check`, `pnpm test`, and `pnpm build` pass.
