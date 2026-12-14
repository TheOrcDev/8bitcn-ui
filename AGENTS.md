# Agent Guidelines - 8bitcn/ui

This file provides essential information for agentic coding assistants working in this repository.

## Project Overview

8bitcn/ui is a retro 8-bit styled component library built with Next.js 16 (App Router), React 19, TypeScript (strict mode), Tailwind CSS v4, and shadcn/ui + Radix UI components. It's a shadcn/ui registry that provides pixelated, gaming-themed components.

**Package Manager**: pnpm
**Registry**: https://ui.shadcn.com/registry
**Installation**: `pnpm dlx shadcn@latest add @8bitcn/[component-name]`

## Commands

### Development
- `pnpm dev` - Start development server (http://localhost:3000)
- `pnpm build` - Build for production
- `pnpm start` - Start production server

### Code Quality
- `pnpm check` - Run Ultracite linting checks (Biome-based)
- `pnpm fix` - Auto-fix linting issues (Ultracite)
- `npx ultracite fix` - Format and fix all issues
- `npx ultracite check` - Check for issues only
- `npx ultracite doctor` - Diagnose Ultracite setup

### Testing
No test framework is currently configured. When adding tests, use Vitest as the preferred testing framework.

## Code Style Guidelines

### Formatting & Linting
This project uses **Ultracite** (Biome-based preset) for automatic formatting and linting. Always run `pnpm fix` before committing. Biome handles most formatting automatically - focus on code quality and logic.

### 8-bit Component Specific Patterns

**Wrapper Pattern**: 8-bit components wrap regular shadcn/ui components rather than replacing them:
```tsx
import { Button as ShadcnButton } from "@/components/ui/button"
import "./styles/retro.css"

export const Button = ({ className, ...props }: ButtonProps) => {
  return (
    <div className="relative">
      <ShadcnButton className={cn("rounded-none", className)} {...props} />
      {/* Pixelated border elements */}
    </div>
  )
}
```

**Pixelated Border Construction**: Prefer drawing the border with CSS on the component's own element over extra elements. Button, Alert and the Carousel step buttons use `::before` and `::after` with borders and box-shadows (see `pixelBorderStyles` in `components/ui/8bit/button.tsx`). A Button is 1 element instead of 15 this way. Older components still use absolute-positioned divs:
```tsx
<div className="absolute -top-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
<div className="absolute -top-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
```
Avoid gradients, `mask` and `clip-path` for these borders: Chromium dithers gradients and antialiases clip paths, so they don't match the old borders pixel for pixel. Check any border change with `node scripts/pixel-border-diff/run.mjs`.

**Required Retro CSS**: All 8-bit components must import the retro stylesheet:
```tsx
import "./styles/retro.css"
```

### Imports
- Use `@/*` path alias for internal imports (configured in tsconfig.json)
  ```tsx
  import { Button } from "@/components/ui/button"
  import { cn } from "@/lib/utils"
  ```
- Import order: External libraries (alphabetical) → Internal `@/*` imports
- Prefer named exports over default exports
- 8-bit components must import retro.css: `import "./styles/retro.css"`

### TypeScript
- **Strict mode enabled** - All types must be properly defined
- Use explicit types for function parameters and return values when they enhance clarity
- Prefer `unknown` over `any` when the type is genuinely unknown
- Use `const` assertions (`as const`) for immutable literal values
- Leverage TypeScript's type narrowing instead of type assertions
- Use meaningful variable names instead of magic numbers

### React & JSX
- Use function components only - no class components
- Call hooks at top level only, never conditionally
- Specify all dependencies in hook dependency arrays correctly
- Use `key` prop for iterables (prefer unique IDs over array indices)
- Nest children between opening/closing tags, not as props
- **Don't define components inside other components**
- For React 19+: Use `ref` as prop instead of `React.forwardRef`

### Next.js Specific
- Use Next.js `<Image>` component for all images (never `<img>` tags)
- Use App Router metadata API for head elements
- Use Server Components for async data fetching
- `"use cache"` directive for cached async data (see `getGithubStars` in `lib/github-stars.ts`)

### Code Organization
- Keep functions focused with reasonable cognitive complexity
- Extract complex conditions into well-named boolean variables
- Use early returns to reduce nesting
- Avoid barrel files (index files that re-export everything)
- Group related code and separate concerns

### Error Handling
- Throw `Error` objects with descriptive messages, not strings
- Use `try-catch` blocks meaningfully in async code
- Prefer early returns over nested conditionals for error cases
- Remove `console.log`, `debugger`, and `alert` from production code

### Performance
- Avoid spread syntax in accumulators within loops
- Use top-level regex literals instead of creating them in loops
- Prefer specific imports over namespace imports
- Avoid creating objects/arrays inside loops when possible

### Naming Conventions
- Components: PascalCase (e.g., `UserProfile`, `Button`)
- Functions/hooks: camelCase (e.g., `useIsMobile`, `calculateTotal`)
- Constants/Types: PascalCase (e.g., `MOBILE_BREAKPOINT`, `ButtonProps`)
- CSS classes: kebab-case (handled by Tailwind)
- Files: kebab-case for utilities, PascalCase for components

### CSS & Styling
- Use Tailwind CSS v4 for all styling
- Use `cn()` utility from `@/lib/utils` for conditional classes
- Avoid inline styles - use Tailwind classes
- Use semantic HTML elements with proper ARIA attributes

### Accessibility
- Provide meaningful alt text for images
- Use proper heading hierarchy (h1 → h2 → h3)
- Add labels for form inputs
- Include keyboard handlers alongside mouse events
- Use semantic elements (`<button>`, `<nav>`, `<main>`) instead of divs with roles

### Security
- Add `rel="noopener"` when using `target="_blank"` on links
- Avoid `dangerouslySetInnerHTML` unless absolutely necessary
- Never use `eval()` or direct `document.cookie` assignment
- Validate and sanitize user input

### Commit Convention
Follow conventional commits: `category(scope): message`

Categories:
- `feat` - New features
- `fix` - Bug fixes (reference issue if applicable)
- `refactor` - Code changes that aren't fixes or features
- `docs` - Documentation changes
- `build` - Build/dependency changes
- `test` - Test changes
- `ci` - CI/CD configuration
- `chore` - Other changes

Example: `feat(components): add new prop to avatar component`

## Registry Structure

Components are registered in `registry.json` with specific patterns:
- **Component entries**: Include retro.css dependency and proper file mappings
- **Block entries**: Pre-built layouts like login forms, player profiles
- **Gaming categories**: Components marked with "gaming" category for game UI elements
- **Dependencies**: Explicitly declare shadcn/ui dependencies via `registryDependencies`
- **Edited by hand**: `registry.json` is the source. `lib/registry-data.test.ts` and `lib/registry-imports.test.ts` fail when an item misses a file or package its files import, the UI SDK setup, its `docs` or the agent guide
- **Usage headers**: the registry adds the comment at the top of each installed `components/ui/8bit/<name>.tsx` from `docs/agent-guide/usage.json` when it serves the file (`lib/usage-header.ts`); the repo's files have none. The item's `docs` holds the same example on one line, and every item that installs such a file ships `docs/agent-guide/AGENTS.md` as `components/ui/8bit/AGENTS.md`. Edit the JSON and the item's `docs` together; `pnpm test` fails when they disagree or an example names a part the file doesn't export.

## File Structure

```
/app              - Next.js App Router pages
/components       - React components
  /ui            - shadcn/ui components
  /ui/8bit       - Retro 8-bit styled components
/lib             - Utility functions
/config          - Configuration files
/hooks           - Custom React hooks
/types           - TypeScript type definitions
/public          - Static assets
```

## Documentation

This project uses **Fumadocs** for documentation generation and management:
- **Docs location**: `content/docs/` directory
- **Configuration**: `source.config.ts` defines docs collection
- **Search**: Built-in search functionality via `/app/api/search/route.ts`
- **MDX support**: Components documented in MDX format with custom components
- **URL structure**: Documentation served at `/docs/*` routes
- **Leaf page templating (`lib/expand-doc-source.ts`)**: Leaf pages under `content/docs/components/` and `content/docs/blocks/` only need frontmatter, their component/example imports, `<ComponentPreview>`, and `## Usage`. At build time (`source.config.ts` `doc.vfile` plugin) and for Copy Page, `/llms-full.txt`, and behavior scanners (`expandDocSource()`), the build injects:
  - the top `<CopyCommandButton>` header (right after the top import block),
  - `## Installation` with `<InstallationCommands>` (right before `## Usage`), and
  - boilerplate imports (`CopyCommandButton`, `InstallationCommands`, `ComponentPreview`).
  - Optional internal frontmatter keys (stripped from Copy Page and `/llms-full.txt`):
    - `card: <blurb>` (or `Title | <blurb>`, or `xs:<blurb>` for `text-xs`): required for every non-excluded leaf under a `<BlockGrid>` directory (missing `card:` throws loudly).
    - `registry: <name>`: when the registry package name differs from the file slug.
    - `install: false`: suppress auto-injected `## Installation` on a page that has `## Usage`.
    - `imports: top`: place injected boilerplate imports above the page's own imports instead of below.
- **Index page helpers**:
  - `<BlockGrid dir="..." [slugs="..."] [exclude="..."] [format="default|inline|multiline"] />` builds card grids from leaf `card:` frontmatter using natural sort (`hero2` before `hero10`). Any leaf in `dir` without `card:` (unless listed in `exclude`) fails loudly.
  - `<CategoryShowcase dir="..." [slugs="..."] [importOrder="..."] />` renders category live previews by reusing each leaf page's `#0` generated preview module (`previewId`, e.g. `blocks/advanced/advanced1#0`) instead of duplicating preview JSX. Pass `importOrder` only when the raw markdown import order in Copy Page / `/llms-full.txt` differs from the display order.

## 8bitcn v2 Non-Negotiable Build Rules

These rules are strict for all v2 block work.

- **Use ONLY 8bitcn components** for all new blocks (`components/ui/8bit/*` and approved 8bitcn wrappers).
- **Never import Lucide, Phosphor, Heroicons, or emoji-based icons** in 8bitcn blocks.
- **Use only 8bit icon sources/components** (approved local 8bit icons / raster-style icon set).
- **No emojis in UI copy, block copy, docs copy, or placeholder text** for 8bitcn blocks.
- **All blocks should feel gamified/playful retro** (copy + structure), while staying production-usable.
- **Descriptions and helper text must default to `text-xs`** because the project font renders larger.
- Build blocks **one-by-one in iterations** for review, not huge all-at-once drops.
- Hardcoded demo content is allowed for showcase blocks.

## Important Notes

- Husky is configured for pre-commit hooks with lint-staged
- Lint-staged runs `pnpm check` on all staged files before commit
- Components are registered in `registry.json` - update when adding/modifying components
- For 8-bit components, make changes for every style variant
- Ultracite excludes: `public/`, `components/ui/`, `hooks/use-mobile.ts`, `lib/utils.ts`, `.source/`

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
