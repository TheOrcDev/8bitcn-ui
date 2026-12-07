// The golden-diffs.md allow-list: differences a lane expects, each with a
// reason. A rule is a Markdown list item with the change kinds it covers
// (A added, M modified, D deleted; combine as `MD`), a backticked path glob,
// a separator (— – : or -) and the reason:
//
//   - M `html/docs/components/*.html` — the sidebar merge reorders two classes
//   - D `r/radix/**`: D1 retires the Radix versions
//
// `*` matches within one path segment and `**` across segments. The first
// segment must be literal (`html/…`, `r/radix/…`), so no rule can cover the
// whole snapshot. Anything else, such as prose bullets, is ignored; a line
// that starts like a rule but doesn't parse is an error.
import { existsSync, readFileSync } from "node:fs";

const RULE_START = /^\s*[-*]\s+[AMD]+\s+`/;
const RULE = /^\s*[-*]\s+([AMD]+)\s+`([^`]+)`\s*(?:—|–|:|-)\s+(\S.*)$/;
const LITERAL_SEGMENT = /^[^*?/]+$/;
const LINE_BREAK = /\r?\n/;
const SPECIAL = /[.+^${}()|[\]\\]/g;
const DOUBLE_STAR = /\*\*/g;
const STAR = /\*/g;
const QUESTION = /\?/g;
const PLACEHOLDER = /\0/g;

function globToRegExp(glob) {
  const source = glob
    .replace(SPECIAL, "\\$&")
    .replace(DOUBLE_STAR, "\0")
    .replace(STAR, "[^/]*")
    .replace(QUESTION, "[^/]")
    .replace(PLACEHOLDER, ".*");
  return new RegExp(`^${source}$`);
}

/**
 * Parses `file`: `{ entries, problems }`. Each entry is
 * `{ kinds, glob, reason, test, used: { A, M, D } }`.
 */
export function loadAllowList(file) {
  if (!existsSync(file)) {
    return { entries: [], problems: [`${file}: no such file`] };
  }
  const entries = [];
  const problems = [];
  const lines = readFileSync(file, "utf8").split(LINE_BREAK);
  for (const [index, line] of lines.entries()) {
    if (!RULE_START.test(line)) {
      continue;
    }
    const where = `${file}:${index + 1}`;
    const match = RULE.exec(line);
    if (!match) {
      problems.push(
        `${where}: a rule needs a kind (A, M, D), a \`glob\`, a separator (— – : -) and a reason`
      );
      continue;
    }
    const [, kinds, glob, reason] = match;
    if (!LITERAL_SEGMENT.test(glob.split("/")[0])) {
      problems.push(
        `${where}: \`${glob}\` must start with a literal folder or file (html/…, r/…)`
      );
      continue;
    }
    entries.push({
      kinds: new Set(kinds),
      glob,
      reason: reason.trim(),
      test: globToRegExp(glob),
      used: { A: 0, M: 0, D: 0 },
    });
  }
  return { entries, problems };
}

/** The first entry covering a `kind` (A, M, D) change to `path`. */
export function allowedBy(entries, path, kind) {
  const entry = entries.find(
    (candidate) => candidate.kinds.has(kind) && candidate.test.test(path)
  );
  if (entry) {
    entry.used[kind] += 1;
  }
  return entry ?? null;
}
