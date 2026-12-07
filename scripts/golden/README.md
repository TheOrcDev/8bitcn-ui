# Golden-output guard

Proves that a refactor changes nothing a user receives. It snapshots a
production build, then compares two snapshots file by file.

```bash
flock /tmp/8bitcn-build.lock pnpm build
pnpm golden:snapshot                  # core + checks + DOM, ~1 min, :3719
pnpm golden:snapshot --screens        # + screenshots, ~9 min, ~200 MB
pnpm golden:snapshot --install        # + install smoke test, ~30 s
pnpm golden:diff <base> <head>        # 0 identical, 1 differences, 2 unusable
```

Compare a base and a head built and snapshotted **on the same machine with the
same `scripts/golden`**. The diff refuses snapshots from different guard
versions, snapshots that recorded errors, and screenshots from another host.

## Snapshot options

| Flag | Effect |
|---|---|
| `--name <n>` / `--out <dir>` | Folder: `$GOLDEN_DIR/<short sha>[-dirty]` by default; `--force` replaces it |
| `--dir <path>` | Snapshot another checkout (its `.next`, git sha, checks, CLI, themes), e.g. a clean base worktree |
| `--port <n>` | Port for the `next start` it runs (default 3719, bound to 127.0.0.1). It fails if the port is taken |
| `--url <origin>` | Use a server that's already running instead |
| `--no-checks`, `--no-dom` | Skip those parts (core alone takes ~5 s) |
| `--screens` | Add screenshots |
| `--install` | Add the install smoke test |
| `--base <snapshot>` | Run the install smoke test only if `r/` differs from that snapshot |
| `--full` | Everything |

`$GOLDEN_DIR` defaults to `~/projects/8bitcn-ui-artifacts/halve-code/golden`.
A snapshot with errors stays at `<out>.partial`, exits 1 and never replaces
`<out>`. `meta.json` records the sha, dirty flag, build id, host, parts and
errors.

## What it captures

**core** (always)

| Path | Source |
|---|---|
| `r/registry.json`, `r/<item>.json`, `r/radix/<item>.json`, `r/legacy-<item>.json` | every registry item, raw bytes as served |
| `r/behaviors*.json`, `r/behaviors/<item>.json` | published behaviors |
| `llms.txt`, `llms-full.txt`, `design.md`, `robots.txt`, `sitemap.xml` | as served (sitemap docs entries sorted) |
| `html/**.html` | server HTML of every sitemap page plus `/dashboard`, `/login`, `/login-with-image`, the two not-found block pages and the 404 page (`_not-found`) |
| `copy-page/docs/**.md`, `copy-page/urls.txt` | each docs page's Copy Page text and `url` prop, from the RSC payload |
| `css/site.css` | every stylesheet, labelled with the content hash the HTML links to |
| `api/search/*.json` | `/api/search` for four queries; result groups sorted by page, since equal scores come out in a per-build order |
| `headers.txt` | status and client-facing headers (content-type, cache-control, location, …) of every URL, including the `/blocks` redirect and `/og` |
| `cli/*` | `8bit-agent.mjs --help`, `list` and `snapshot` of `/docs/components/switch`, text and `--json` |

**checks**: `behaviors:coverage --strict` output and `size:components --json`.

**dom** (Playwright's Chromium)
- `dom/**.html`: post-hydration DOM of every page above at 1440 px, light.
- `dom/_mobile-menu.html`: the opened mobile menu at 390 px.
- `dom/_docs-sidebar.html`, `dom/_blocks-sidebar.html`: both sidebars.
- `vars/<theme>-<mode>.json`: computed custom properties of `<body>` for all 21 themes in light and dark.

**screens** (`--screens`)
- `screens/<1440|390>-<light|dark>/**.png`: every page, full page, plus the opened mobile menu.
- `themes/<theme>-<mode>/*.png`: `/themes`, button, card and health-bar docs in every theme and mode.

**install** (`--install`): `shadcn@4.24.1 add` of 15 items (components, blocks,
a game, theme files, `radix/dialog`) from the snapshot's server into a cached
`create-next-app@16.3.0` + `shadcn init` app under `/tmp/8bitcn-golden-install`,
then `tsc --noEmit`.
- `install/files/**`: every file it created or changed, except `package.json`, whose version ranges resolve to whatever npm has that day.
- `install/dependencies.txt`: dependency names it added (versions drift, so they aren't kept).
- `install/tsc.txt`: the exit code and output.

## Determinism

**Removed from HTML** (it changes per build, not per code):
- JS chunk scripts and preloads, Next's inline RSC payload and streaming scripts.
- The hash in `/_next/static/media` names.
- Stylesheet URLs, which become `css:<content hash>`, so each page's stylesheet list and order stay.
- Nonces and React `useId` values (numbered by first use).

**Kept:** JSON-LD, font preloads, and the whitespace between tags (one tag per line, with the whitespace at the start of the next line).

**Browser runs** are made repeatable:
- A paused fake clock that moves in fixed steps.
- A seeded `Math.random`.
- Other origins blocked.
- Every page scrolled through so all lazy previews load.

**Live data is masked**, with the reason:
- `/contributors` is built from an anonymous GitHub API call at build time. Rate limits give 0 contributors and the counts grow anyway, so its grid and counts are replaced. The page reads no token.
- The header's GitHub star count.

The CLI's server origin becomes `<server>`. `/og` failed in one local build ("unsupported image format") and rendered in another, so it never fails the snapshot: `og/*.png` is saved when it renders, and its outcome is always in `headers.txt`.

## Self-test

`node scripts/golden/selftest.mjs` (about 1 s) checks the signal handling in `process.mjs`: once a signal arrives, no new child starts, no child survives, and the run's temp dirs are removed.

## Reading the diff

```
golden diff base → head [core, checks, dom]: 860 files, 2 unexplained (A 0, M 2, D 0), 0 allowed (A 0, M 0, D 0)
by group: r 1, html 1
M r/button.json files[components/ui/8bit/button.tsx] +1 -1
    @@ 42
    -      "border-foreground"
    +      "border-foregrounds"
M screens/1440-light/docs/components/button.png 312 px (0.02%) in 40x8 at 610,402
    diff image: /tmp/golden-diffs/base--head/screens/1440-light/docs/components/button.png
```

- Registry items are compared per `files[].content`, other JSON pretty-printed, PNGs pixel by pixel. A diff image marks changed pixels in red.
- Only parts both snapshots have are compared.
- When `r/` differs, it reminds you to run the install smoke test.
- `--names` lists paths only; `--lines <n>` and `--files <n>` show more; `--images <dir>` chooses where diff images go.

## Allow-list

Put expected differences in `golden-diffs.md`. The diff reads `./golden-diffs.md`
when it exists, or the file given with `--allow <file>`; a missing file is an
error (exit 2). A rule is a list item with the change kinds it covers (`A`
added, `M` modified, `D` deleted, combinable as `MD`), a backticked path
glob, a separator (`—`, `–`, `:` or `-`) and a reason:

```markdown
- M `html/docs/components/*.html` — M8 merges the sidebars; class order changes
- D `r/radix/**`: D1 retires the Radix versions
```

- `*` matches within a path segment and `**` across segments. The first segment must be literal (`html/…`, `r/…`), so no rule can cover the whole snapshot.
- A rule allows only the kinds it names, so a modify rule never hides a deletion.
- Bullets that don't start with a kind are notes and are ignored. A line that starts like a rule but doesn't parse, for example one with no separator or reason, is an error.
- The summary line splits unexplained and allowed changes into A/M/D, and each rule prints how many files of each kind it covered.
