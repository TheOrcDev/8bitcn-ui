# Golden-output guard

Proves that a refactor changes nothing a user receives. It snapshots a
production build over HTTP, then compares two snapshots file by file.

```bash
pnpm build
pnpm golden:snapshot                 # starts `next start` on :3721, writes $GOLDEN_DIR/<sha>
pnpm golden:diff <base> <head>       # exit 0 = identical, 1 = differences listed
```

- `$GOLDEN_DIR` defaults to `~/projects/8bitcn-ui-artifacts/halve-code/golden`.
  A snapshot is named after `git rev-parse --short HEAD`, with `-dirty` when
  tracked files have uncommitted changes. `--name <name>` or `--out <dir>`
  picks another place; `--force` replaces an existing one.
- `--url http://127.0.0.1:<port>` uses a server that's already running instead
  of starting one. `--port <n>` changes the port of the server it starts.
- The snapshot is of whatever `.next` holds. Build the tree you mean to capture
  first; `meta.json` records the sha, the dirty flag and the build id.
- One snapshot takes a few seconds.

## What it captures

| Path | Source |
|---|---|
| `r/registry.json`, `r/<item>.json` | every registry item, raw bytes as served |
| `r/radix/<item>.json`, `r/legacy-<item>.json` | Radix UI versions and aliases (probed for every item) |
| `r/behaviors.json`, `r/behaviors.schema.json`, `r/behaviors/<item>.json` | published behaviors |
| `llms.txt`, `llms-full.txt`, `design.md`, `robots.txt`, `sitemap.xml` | as served |
| `copy-page/docs/**.md` | the text each docs page's Copy Page button copies, read from the page's RSC data |
| `html/**.html` | server HTML of every sitemap page, normalized |
| `css/site.css` | every stylesheet those pages load, one rule per line |
| `cli/*` | `8bit-agent.mjs --help`, and `list /docs/components/switch` (text and `--json`) against the same server |

HTML normalization removes only what changes from build to build without
changing what a user gets: `/_next/static` hashes, chunk `<script>` and preload
tags, the inline RSC payload (its text is captured in `copy-page/`), nonces and
Next's streaming scripts. React `useId` values become numbered placeholders, and
streamed Suspense segments (`<div hidden id="S:n">`) are put in id order, since
the server emits them in the order they finish.

## Reading the diff

```
golden diff d1fa0a0 → 1a2b3c4: 640 files, 2 changed, 0 added, 0 removed
by group: r 1, html 1
M r/button.json files[components/ui/8bit/button.tsx] +1 -1
    @@ 42
    -      "border-foreground"
    +      "border-foregrounds"
```

Registry item JSON is compared per `files[].content`, so a component change
shows as the changed lines of that file. `--names` lists paths only;
`--lines <n>` and `--files <n>` show more.
