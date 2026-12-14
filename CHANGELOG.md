# Changelog

## Unreleased (minor)

### Deprecated: Radix UI registry versions

8bitcn's 43 Radix UI registry items (`@8bitcn/radix/<name>` and the `@8bitcn/legacy-<name>` alias) are deprecated. They stay available for one release cycle and will be removed in the release after next, after which `@8bitcn/<name>` (UI SDK) will be the only registry variant.

- **Already-installed files keep working.** 8bitcn copies component files into your repository, and upstream Radix UI (`radix-ui` and the `@radix-ui/react-*` packages the Radix UI items use) is not deprecated. Only 8bitcn's Radix registry items are being retired.
- **Migration guide:** see `/docs/migration-ui-sdk` for the per-component prop differences, state selectors, and React 19 + `@layer ui-sdk` setup.

### Pixel borders drawn with CSS

Button, Alert and the Carousel step buttons now draw their pixel borders with CSS on the component itself, no longer with extra elements. It looks the same: a screenshot diff (`node scripts/pixel-border-diff/run.mjs`) compares every variant, size, theme, light and dark mode, phone and desktop width, at 1× and 2× pixel density, and every pixel matches. Fewer DOM nodes makes pages with many buttons mount and update faster: a Button is 1 element instead of 15.

Markup changes, if your code targets the removed elements:

- **Button** (UI SDK and Radix versions): the `<span data-slot="button-decorations">` and its 14 (icon size: 6) child spans are gone. The border is drawn by the button's `::before` and `::after` and two side-bar box-shadows. The button gets a new `data-pixel-border` attribute (`shaded`, `outline` or `icon`; absent on ghost and link) for selectors that need to hide it, for example `[&_[data-pixel-border]]:before:hidden [&_[data-pixel-border]]:after:hidden [&_[data-pixel-border]]:[--tw-ring-offset-shadow:0_0_#0000]`, which is what Button Group now uses. `variant`, `size`, `font`, `asChild`, `className` and the other props are unchanged.
- **Alert**: the 12 border `<div>`s after the alert are gone. The wrapper `<div>` stays (it keeps the alert's layout in flex and grid parents) and now draws the border, with `data-pixel-border="outline"`.
- **Carousel** (UI SDK version): the step buttons' `<span data-slot="button-decorations">` frame is gone; the step buttons draw it themselves and get `data-pixel-border="icon"`.
- The border uses the element's `::before` and `::after`, so your own `before:` or `after:` classes on these components now replace part of the border.
- The side bars live in Tailwind's `--tw-ring-offset-shadow` slot: `ring-*` focus rings and `shadow-*` utilities still combine with them, but a `ring-offset-*` class on a Button or Alert replaces the side bars.
- The border is now sized in `px` (6 px, 5 px for the icon frame below `md`). Before, most of it was in `rem`, so it only differs if your root font size isn't 16 px.
