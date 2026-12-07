// HTML normalization shared by the server HTML and the browser DOM captures.
// It removes only what changes from build to build without changing what a
// user gets:
// - JS chunk <script>s and JS chunk preloads (their names are content hashes);
// - Next's inline RSC payload and streaming scripts ($RC, $RS, $RT, ...);
// - the hash part of /_next/static/media names (the asset name stays);
// - stylesheet hrefs, replaced by a hash of the stylesheet's content, so each
//   page's stylesheet list and order stay visible;
// - nonces and React useId values (numbered by first use).
// JSON-LD and other typed scripts, font preloads and the whitespace between
// tags are kept: one tag per line, and whitespace between two tags is written
// out (\n as "\\n") at the start of the next line. Live data fetched at build or
// load time (GitHub contributors and stars) is masked.

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const SCRIPT_SRC = /\bsrc="[^"]*\/_next\/static\//;
const SCRIPT_TYPE = /\btype="([^"]*)"/;
const NEXT_SCRIPT_BODY = /self\.__next_f|\$R[CSTVX]\b|\$RC=|\$RT=/;
const CHUNK_PRELOAD =
  /<link\b[^>]*\brel="(?:preload|modulepreload)"[^>]*\bhref="\/_next\/static\/chunks\/[^"]*\.js"[^>]*>/g;
const STYLESHEET_HREF =
  /(<link\b[^>]*\brel="stylesheet"[^>]*\bhref=")(\/_next\/static\/[^"]+)(")/g;
const NEXT_CHUNK = /\/_next\/static\/chunks\/[^"'\s),\\]+/g;
const NEXT_MEDIA =
  /(\/_next\/static\/media\/[^"'\s),\\]+?)\.[0-9a-z_-]{8,}\.(\w+)/g;
const HASHED_QUERY = /\?([\w-]+)\.[0-9a-z]{8,}\.(\w+)/g;
const NONCE = /\snonce="[^"]*"/g;
// Server (`_R_x_`) and client (`_r_n_`) useId values, and older forms.
const REACT_ID = /_[Rr]_[0-9a-zA-Z]+_|«[0-9a-zA-Z]+»|:[Rr][0-9a-zA-Z]+:/g;
const TAG_BOUNDARY = />(\s*)</g;
const NEWLINE = /\n/g;
const JS_TYPES = new Set(["", "text/javascript", "module"]);
const SEGMENT_START = /<div hidden(?:="")? id="S:(\d+)">/g;
const DIV_TAG = /<(\/?)div[\s>]/g;
const CONTRIBUTOR_COUNT =
  />\d+((?:<!-- -->|\s)*(?:Contributors|Total Contributions)<)/g;
const CONTRIBUTOR_GRID =
  '<div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">';
// React may hoist image preloads for the contributor avatars into <head>
// after hydration, depending on timing.
const AVATAR_PRELOAD =
  /<link\b(?=[^>]*\brel="preload")(?=[^>]*avatars\.githubusercontent\.com)[^>]*>/g;
const CONTRIBUTOR_PLACEHOLDER =
  '<div data-golden="contributor list omitted: live GitHub API data"></div>';

/**
 * In-page twin of the live-data masks, for screenshots: run with
 * `page.evaluate(maskLiveDataInPage)` before capturing.
 */
export function maskLiveDataInPage() {
  for (const el of document.querySelectorAll('[data-testid="github-stars"]')) {
    el.textContent = "*";
  }
  if (location.pathname !== "/contributors") {
    return;
  }
  for (const el of document.querySelectorAll(
    "div.grid.grid-cols-1.gap-6.md\\:grid-cols-2.lg\\:grid-cols-3"
  )) {
    el.replaceChildren();
  }
  for (const el of document.querySelectorAll('[data-slot="badge"]')) {
    const text = el.textContent.trim();
    // biome-ignore lint/performance/useTopLevelRegex: runs in the page, where module scope isn't available.
    if (/^\d+\s*(Contributors|Total Contributions)$/.test(text)) {
      // biome-ignore lint/performance/useTopLevelRegex: runs in the page, where module scope isn't available.
      el.textContent = text.replace(/^\d+/, "#");
    }
  }
}

/** Stable placeholders for React useId values, numbered by first use. */
function normalizeReactIds(html) {
  const ids = new Map();
  return html.replace(REACT_ID, (id) => {
    if (!ids.has(id)) {
      ids.set(id, `_R${ids.size}_`);
    }
    return ids.get(id);
  });
}

/** Index just past the `</div>` that closes the div opened at `start`. */
function closingDivEnd(html, start) {
  DIV_TAG.lastIndex = start;
  let depth = 0;
  for (let match = DIV_TAG.exec(html); match; match = DIV_TAG.exec(html)) {
    depth += match[1] === "/" ? -1 : 1;
    if (depth === 0) {
      // `</div>` matched with its `>`; `<div ` would need the rest of the tag.
      return html.indexOf(">", match.index) + 1;
    }
  }
  return html.length;
}

/**
 * Streamed Suspense content arrives as `<div hidden id="S:n">` segments in
 * whatever order the server finished them. Collect the top-level ones and put
 * them back, sorted by id, where the first one was.
 */
function sortStreamedSegments(html) {
  const segments = [];
  let rest = "";
  let firstAt = -1;
  let cursor = 0;
  SEGMENT_START.lastIndex = 0;
  for (
    let match = SEGMENT_START.exec(html);
    match;
    match = SEGMENT_START.exec(html)
  ) {
    const end = closingDivEnd(html, match.index);
    rest += html.slice(cursor, match.index);
    if (firstAt === -1) {
      firstAt = rest.length;
    }
    segments.push({ id: Number(match[1]), text: html.slice(match.index, end) });
    cursor = end;
    SEGMENT_START.lastIndex = end;
  }
  if (segments.length === 0) {
    return html;
  }
  rest += html.slice(cursor);
  const sorted = segments
    .toSorted((a, b) => a.id - b.id)
    .map((segment) => segment.text)
    .join("");
  return rest.slice(0, firstAt) + sorted + rest.slice(firstAt);
}

/**
 * /contributors is built from an unauthenticated GitHub API call at build
 * time: rate limits return 0 contributors, and the counts grow anyway. Its
 * grid, the two counts and any avatar preloads are build-environment data,
 * not code output.
 */
function maskContributors(html) {
  const out = html
    .replace(CONTRIBUTOR_COUNT, ">#$1")
    .replace(AVATAR_PRELOAD, "");
  const start = out.indexOf(CONTRIBUTOR_GRID);
  if (start === -1) {
    return out;
  }
  return (
    out.slice(0, start) +
    CONTRIBUTOR_PLACEHOLDER +
    out.slice(closingDivEnd(out, start))
  );
}

/** Per-page masks for live data, keyed by pathname. */
const LIVE_DATA = new Map([["/contributors", maskContributors]]);

/** Drops Next's chunk and streaming scripts; keeps JSON-LD and the rest. */
function stripNextScript(tag, attributes, body) {
  if (SCRIPT_SRC.test(attributes)) {
    return "";
  }
  const type = SCRIPT_TYPE.exec(attributes)?.[1] ?? "";
  return JS_TYPES.has(type) && NEXT_SCRIPT_BODY.test(body) ? "" : tag;
}

/**
 * `path` (the page's pathname) turns on that page's live-data mask.
 * `cssHashes` maps a stylesheet href to a hash of its content.
 */
export function normalizeHtml(html, path, cssHashes = new Map()) {
  const masked = LIVE_DATA.get(path)?.(html) ?? html;
  const stripped = sortStreamedSegments(masked)
    .replace(SCRIPT_TAG, stripNextScript)
    .replace(CHUNK_PRELOAD, "")
    .replace(
      STYLESHEET_HREF,
      (_, start, href, end) =>
        `${start}css:${cssHashes.get(href) ?? "unknown"}${end}`
    )
    .replace(NONCE, "")
    .replace(NEXT_CHUNK, "/_next/static/chunks/*")
    .replace(NEXT_MEDIA, "$1.*.$2")
    .replace(HASHED_QUERY, "?$1.*.$2");
  const lines = normalizeReactIds(stripped).replace(
    TAG_BOUNDARY,
    (_, space) => `>\n${space.replace(NEWLINE, "\\n")}<`
  );
  return `${lines.trim()}\n`;
}

/** `/` → `index`, `/docs/x` → `docs/x`: the file name for a page. */
export function pagePath(pathname) {
  return pathname === "/" ? "index" : pathname.slice(1);
}
