import type {
  AgentComponent,
  Behavior,
  BehaviorInput,
  DomQuery,
} from "./types";

const PLACEHOLDER_PATTERN = /\{\{\s*([\w-]+)\s*\}\}/g;
const WHOLE_PLACEHOLDER_PATTERN = /^\{\{\s*([\w-]+)\s*\}\}$/;
const REF_PATTERN = /^c\d+$/;
const DIACRITICS_PATTERN = /\p{Diacritic}/gu;
const WORD_SPLIT_PATTERN = /[^\p{L}\p{N}]+/u;

/* ------------------------------------------------------------------ inputs */

export function inputValues(
  behavior: Behavior,
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const [name, input] of Object.entries(behavior.inputs ?? {})) {
    values[name] = coerceInput(input, overrides[name] ?? input.default);
  }
  return values;
}

function coerceInput(input: BehaviorInput, value: unknown) {
  if (input.type === "number" && typeof value === "string") {
    const parsed = Number(value);
    return Number.isNaN(parsed) ? value : parsed;
  }
  if (input.type === "boolean" && typeof value === "string") {
    return value === "true";
  }
  return value;
}

/**
 * Replaces `{{name}}` placeholders. A string that is exactly one placeholder
 * takes the input's typed value (so `"{{level}}"` becomes the number 40).
 */
export function substitute<T>(value: T, inputs: Record<string, unknown>): T {
  if (typeof value === "string") {
    const whole = value.match(WHOLE_PLACEHOLDER_PATTERN);
    if (whole && whole[1] in inputs) {
      return inputs[whole[1]] as T;
    }
    return value.replace(PLACEHOLDER_PATTERN, (match, name: string) =>
      name in inputs ? String(inputs[name]) : match
    ) as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => substitute(entry, inputs)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [
        key,
        substitute(entry, inputs),
      ])
    ) as T;
  }
  return value;
}

/* ----------------------------------------------------------- subset match */

export interface MatchResult {
  ok: boolean;
  /** Dotted path of the first mismatch, such as `items[1].label`. */
  path?: string;
}

/**
 * `expected` must be contained in `actual`: objects match key by key, arrays
 * match item by item with the same length, and everything else with
 * `Object.is` (strings also match case-insensitively, the way the bridge
 * matches labels).
 */
export function subsetMatch(
  expected: unknown,
  actual: unknown,
  path = ""
): MatchResult {
  if (Array.isArray(expected)) {
    return arrayMatch(expected, actual, path);
  }
  if (expected && typeof expected === "object") {
    return objectMatch(expected as Record<string, unknown>, actual, path);
  }
  const at = path || "(root)";
  if (typeof expected === "string" && typeof actual === "string") {
    return { ok: normalize(expected) === normalize(actual), path: at };
  }
  return { ok: Object.is(expected, actual), path: at };
}

function arrayMatch(
  expected: unknown[],
  actual: unknown,
  path: string
): MatchResult {
  if (!Array.isArray(actual) || actual.length !== expected.length) {
    return { ok: false, path: path || "(root)" };
  }
  for (const [index, entry] of expected.entries()) {
    const result = subsetMatch(entry, actual[index], `${path}[${index}]`);
    if (!result.ok) {
      return result;
    }
  }
  return { ok: true };
}

function objectMatch(
  expected: Record<string, unknown>,
  actual: unknown,
  path: string
): MatchResult {
  if (!actual || typeof actual !== "object") {
    return { ok: false, path: path || "(root)" };
  }
  for (const [key, value] of Object.entries(expected)) {
    const result = subsetMatch(
      value,
      (actual as Record<string, unknown>)[key],
      path ? `${path}.${key}` : key
    );
    if (!result.ok) {
      return result;
    }
  }
  return { ok: true };
}

/* ------------------------------------------------------------ name lookup */

export function normalize(text: string) {
  return text.normalize("NFD").replace(DIACRITICS_PATTERN, "").toLowerCase();
}

function words(text: string | undefined) {
  return text ? normalize(text).split(WORD_SPLIT_PATTERN).filter(Boolean) : [];
}

/** Whole words in order, the way the bridge reads `"Name"` (not "Username"). */
export function namesMatch(query: string, text: string | undefined) {
  const wanted = words(query);
  const have = words(text);
  if (wanted.length === 0 || have.length < wanted.length) {
    return false;
  }
  for (let start = 0; start <= have.length - wanted.length; start++) {
    if (wanted.every((word, offset) => have[start + offset] === word)) {
      return true;
    }
  }
  return false;
}

export function isRef(ref: string) {
  return REF_PATTERN.test(ref);
}

export interface Located {
  element?: HTMLElement | null;
  entry: AgentComponent;
}

export type ElementOf = (ref: string) => HTMLElement | null | undefined;

function exactName(query: string, entry: AgentComponent) {
  return entry.label ? normalize(entry.label) === normalize(query) : false;
}

function candidatesFor(query: string, entries: Located[]) {
  const byLabel = entries.filter(
    ({ entry }) =>
      namesMatch(query, entry.label) ||
      namesMatch(query, entry.row) ||
      entry.component === normalize(query)
  );
  // An exact label wins, then a kind (`dialog`), then a word in a label.
  const exact = byLabel.filter(({ entry }) => exactName(query, entry));
  if (exact.length > 0) {
    return exact;
  }
  const kind = byLabel.filter(
    ({ entry }) => entry.component === normalize(query)
  );
  return kind.length > 0 ? kind : byLabel;
}

/**
 * Finds the snapshot entries a step or expectation names, inside `root`.
 * Supports refs (`c3`), labels, kinds (`slider`) and `Place > Label`, where
 * the place is a component (label or kind) that contains the target, or a
 * word in the target's `section`.
 */
export function locate(
  ref: string,
  snapshot: AgentComponent[],
  elementOf: ElementOf,
  root?: Element | null,
  { regions = true }: { regions?: boolean } = {}
): Located[] {
  const located: Located[] = snapshot
    .filter((entry) => entry.ref !== "more" && entry.ref !== "closed")
    .map((entry) => ({ entry, element: safeElementOf(elementOf, entry.ref) }));

  if (isRef(ref)) {
    return located.filter(({ entry }) => entry.ref === ref);
  }

  const inRoot = root
    ? located.filter(({ element }) => element && root.contains(element))
    : located;

  const parts = ref.split(">").map((part) => part.trim());
  const name = parts.pop() ?? ref;
  let scope = inRoot;

  for (const place of parts) {
    const containers = candidatesFor(place, scope);
    scope = scope.filter(
      ({ entry, element }) =>
        (entry.section ? namesMatch(place, entry.section) : false) ||
        containers.some(
          (container) =>
            container.entry.ref !== entry.ref &&
            container.element &&
            element &&
            container.element.contains(element)
        ) ||
        (regions && inNamedRegion(element, place))
    );
  }

  return candidatesFor(name, scope);
}

/**
 * Whether `element` sits in a labelled region of the page named `place`,
 * such as a docs preview's stage ("8-bit Dropdown Menu component > menu").
 * The bridge reads those regions as sections too.
 */
function inNamedRegion(element: Element | null | undefined, place: string) {
  let current = element?.parentElement ?? null;
  while (current) {
    if (
      (current.hasAttribute("aria-label") ||
        current.hasAttribute("aria-labelledby")) &&
      exactRegionName(place, accessibleName(current))
    ) {
      return true;
    }
    current = current.parentElement;
  }
  return false;
}

function exactRegionName(place: string, name: string) {
  return normalize(place).trim() === normalize(name).trim();
}

function safeElementOf(elementOf: ElementOf, ref: string) {
  try {
    return elementOf(ref) ?? null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------- DOM checks */

const IMPLICIT_ROLES: Record<string, string> = {
  a: "link",
  article: "article",
  aside: "complementary",
  button: "button",
  dialog: "dialog",
  footer: "contentinfo",
  form: "form",
  h1: "heading",
  h2: "heading",
  h3: "heading",
  h4: "heading",
  h5: "heading",
  h6: "heading",
  header: "banner",
  hr: "separator",
  img: "img",
  li: "listitem",
  main: "main",
  nav: "navigation",
  ol: "list",
  progress: "progressbar",
  section: "region",
  table: "table",
  td: "cell",
  textarea: "textbox",
  th: "columnheader",
  tr: "row",
  ul: "list",
};

export function roleOf(element: Element) {
  const explicit = element.getAttribute("role");
  if (explicit) {
    return explicit.split(" ")[0];
  }
  const tag = element.tagName.toLowerCase();
  if (tag === "input") {
    const type = element.getAttribute("type") ?? "text";
    if (type === "checkbox" || type === "radio") {
      return type;
    }
    return type === "range" ? "slider" : "textbox";
  }
  return IMPLICIT_ROLES[tag];
}

export function accessibleName(element: Element) {
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    const text = labelledBy
      .split(" ")
      .map((id) => element.ownerDocument.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
    if (text) {
      return text;
    }
  }
  const ariaLabel = element.getAttribute("aria-label")?.trim();
  if (ariaLabel) {
    return ariaLabel;
  }
  // <label for> and wrapping <label>s name native form controls.
  const labels =
    "labels" in element ? (element as HTMLInputElement).labels : null;
  const labelText = Array.from(labels ?? [], (label) => label.textContent ?? "")
    .join(" ")
    .trim();
  if (labelText) {
    return labelText;
  }
  return (
    element.getAttribute("alt") ??
    element.getAttribute("title") ??
    element.textContent ??
    ""
  ).trim();
}

/** Elements inside `root` that satisfy every field of the query. */
export function queryDom(root: Element, query: DomQuery): Element[] {
  const pool = query.selector
    ? Array.from(root.querySelectorAll(query.selector))
    : Array.from(root.querySelectorAll("*"));

  return pool.filter((element) => {
    if (query.role && roleOf(element) !== query.role) {
      return false;
    }
    if (query.name && !namesMatch(query.name, accessibleName(element))) {
      return false;
    }
    if (
      query.text &&
      !normalize(element.textContent ?? "").includes(normalize(query.text))
    ) {
      return false;
    }
    return true;
  });
}

export function describeDomQuery(query: DomQuery) {
  const parts = [
    query.role ? `role ${query.role}` : "",
    query.selector ?? "",
    query.name ? `named "${query.name}"` : "",
    query.text ? `with "${query.text}"` : "",
  ];
  return parts.filter(Boolean).join(" ");
}
