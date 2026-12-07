// The golden-diffs.md allow-list: differences a lane expects, each with a
// reason. One entry per Markdown list item, a backticked path glob, then the
// reason:
//
//   - `html/docs/components/*.html` — the sidebar merge reorders two classes
//   - `r/radix/**`: Radix retirement (D1)
//
// `*` matches within one path segment, `**` across segments. Other lines are
// ignored, so the file can carry headings and notes.
import { readFileSync } from "node:fs";

const ENTRY = /^\s*[-*]\s+`([^`]+)`\s*(?:[—–:-]\s*)?(.*)$/;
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
 * Parses `file`: `{ entries: [{ glob, reason, test, used }], problems }`.
 * An entry without a reason is a problem.
 */
export function loadAllowList(file) {
  const entries = [];
  const problems = [];
  const lines = readFileSync(file, "utf8").split("\n");
  for (const [index, line] of lines.entries()) {
    const match = ENTRY.exec(line);
    if (!match) {
      continue;
    }
    const [, glob, reason] = match;
    if (reason.trim() === "") {
      problems.push(`${file}:${index + 1}: \`${glob}\` has no reason`);
    } else {
      entries.push({
        glob,
        reason: reason.trim(),
        test: globToRegExp(glob),
        used: 0,
      });
    }
  }
  return { entries, problems };
}

/** The first entry whose glob matches `path`, counting the use. */
export function allowedBy(entries, path) {
  const entry = entries.find((candidate) => candidate.test.test(path));
  if (entry) {
    entry.used += 1;
  }
  return entry ?? null;
}
