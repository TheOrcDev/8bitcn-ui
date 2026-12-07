---
name: fumadocs-mdx-structure
description: Create MDX documentation files with proper frontmatter, imports, and component integration. Apply when creating or updating Fumadocs documentation pages in content/docs/.
---

## Fumadocs MDX Structure

Create well-structured MDX documentation files for 8-bit components following the established patterns.

### Frontmatter Pattern

```mdx
---
title: Component Name
description: Brief description of the 8-bit component.
card: Short card blurb for the index grid
---
```

Internal frontmatter keys (stripped automatically from Copy Page and `/llms-full.txt`):
- `card` — **required** for every non-excluded leaf under a `<BlockGrid>` directory (`Blurb`, `Custom Title | Blurb`, or `xs:Blurb` for `text-xs`). Missing `card:` throws loudly at build/test time.
- `registry` — optional; set when the `@8bitcn/<name>` package differs from the file slug.
- `install: false` — optional; suppress auto-injected `## Installation` on a page with `## Usage`.
- `imports: top` — optional; place injected boilerplate imports before page imports.

### Auto-Injected Boilerplate (`lib/expand-doc-source.ts`)

Do **not** hand-write the boilerplate copy header, `## Installation` section, or imports for `CopyCommandButton`, `InstallationCommands`, and `ComponentPreview` on standard leaf pages under `content/docs/components/` or `content/docs/blocks/`. `source.config.ts` (`expandLeafBody`) injects them at build time, and Copy Page / `/llms-full.txt` / behavior e2e scanners call `expandDocSource()` to materialize them:
- Copy-command `<CopyCommandButton>` wrapper is injected after the top import block.
- `## Installation` + `<InstallationCommands packageName="..." />` is injected before `## Usage` (unless `install: false`).
- `CopyCommandButton`, `InstallationCommands`, and `ComponentPreview` imports are injected automatically.

Only write these blocks inline when a page needs custom layout (e.g., an extra action link next to `CopyCommandButton` or a non-standard `## Installation` placement).

### Import Pattern

Only import the component(s) and helpers actually rendered in previews:

```mdx
import { ComponentName } from "@/components/ui/8bit/component-name";
```

### Component Preview

Wrap component examples:

```mdx
<ComponentPreview title="8-bit ComponentName component" name="component-name">
  <ComponentName>Example</ComponentName>
</ComponentPreview>
```

### Usage Section

Place `## Usage` after the previews; `## Installation` is inserted automatically right above it:

```mdx
## Usage

---

```tsx
import { ComponentName } from "@/components/ui/8bit/component-name"
```

```tsx
<ComponentName variant="outline">Example</ComponentName>
```
```

### Index Pages (`<BlockGrid>` and `<CategoryShowcase>`)

- Card-grid index pages use `<BlockGrid dir="..." [slugs="..."] [exclude="..."] [format="default|inline|multiline"] />`, reading `card:` frontmatter from naturally sorted leaf pages.
- Live-preview category index pages use `<CategoryShowcase dir="..." [slugs="..."] [importOrder="..."] />`, reusing each leaf's `#0` preview module (`previewId`) instead of duplicating preview JSX. Pass `importOrder` only if raw markdown import order must differ from display order.

### Complete Example

```mdx
---
title: Button
description: Displays an 8-bit button component.
card: Clickable buttons with pixel borders
---

import { Button } from "@/components/ui/8bit/button";

<ComponentPreview title="8-bit button component" name="button">
  <Button>Button</Button>
</ComponentPreview>

## Usage

---

```tsx
import { Button } from "@/components/ui/8bit/button"
```

```tsx
<Button variant="outline">Button</Button>
```
```

### Key Principles

1. **Frontmatter required** - `title`, `description`, and `card` (for indexed leaf pages) are mandatory
2. **Minimal imports** - Import only previewed components; `CopyCommandButton`, `InstallationCommands`, and `ComponentPreview` are auto-injected
3. **No boilerplate duplication** - Let `expandDocSource` inject the copy-command header and `## Installation`
4. **ComponentPreview** - Use for all component examples
5. **Code blocks** - Use ```tsx for TypeScript examples
6. **Section separators** - Use `---` after headings
7. **8-bit imports** - Use `@/components/ui/8bit/` path

### File Location

Place documentation files in:
- `content/docs/components/component-name.mdx` for components
- `content/docs/blocks/category/block-name.mdx` for blocks
