import { elementOf } from "@ui-sdk/core/observe";
import { createAgent, registerTools } from "@ui-sdk/react/agent";

type AgentInstance = ReturnType<typeof createAgent>;
type SnapshotEntry = ReturnType<AgentInstance["snapshot"]>[number];
type ObservedChange = Parameters<Parameters<AgentInstance["subscribe"]>[0]>[0];

export interface AgentRuntimeOptions {
  behaviorsBaseUrl?: string;
  items?: string[];
  webMcp?: boolean;
}

export interface BehaviorStep {
  action: string;
  args?: unknown[];
  ref: string;
}

export interface PublishedBehavior {
  ciOnly?: boolean;
  expect: BehaviorExpectation[];
  id: string;
  inputs?: Record<string, { default?: unknown; enum?: unknown[]; type: string }>;
  intent?: string;
  needsPerson?: boolean;
  steps: BehaviorStep[];
  title: string;
}

export interface PublishedBehaviorSpec {
  behaviors: PublishedBehavior[];
  item: string;
  preview?: string;
}

type BehaviorExpectation =
  | { ref: string; state: Record<string, unknown> }
  | { absent: true; ref: string }
  | { ref: string; refused: string }
  | {
      change: { key: string; ref?: string; source?: string; value?: unknown };
    }
  | {
      dom: {
        count?: number;
        name?: string;
        role?: string;
        selector?: string;
        text?: string;
      };
    };

export interface BehaviorRunRow {
  id: string;
  message: string;
  status: "failed" | "passed" | "skipped";
  title: string;
}

export interface BehaviorRunResult {
  failed: number;
  item: string;
  passed: number;
  results: BehaviorRunRow[];
  skipped: number;
}

export interface BehaviorListItem {
  behaviors: {
    ciOnly: boolean;
    id: string;
    intent: string;
    needsPerson: boolean;
    title: string;
  }[];
  item: string;
  mounted: boolean;
}

export interface UserBehaviorsApi {
  get: (
    item: string,
    opts?: { baseUrl?: string }
  ) => Promise<PublishedBehaviorSpec | null>;
  list: (opts?: {
    baseUrl?: string;
    items?: string[];
  }) => Promise<{ items: BehaviorListItem[]; mounted: string[] }>;
  run: (
    target: string,
    opts?: {
      baseUrl?: string;
      inputs?: Record<string, Record<string, unknown>>;
      only?: string[];
      spec?: PublishedBehaviorSpec;
      timeoutMs?: number;
    }
  ) => Promise<BehaviorRunResult>;
}

interface User8bitcnGlobal {
  agent?: AgentInstance;
  behaviors?: unknown;
  elementOf?: typeof elementOf;
  userBehaviors?: UserBehaviorsApi;
}

const DEFAULT_BASE_URL = "https://8bitcn.com";
const DEFAULT_TIMEOUT_MS = 1500;
const POLL_MS = 50;
const DIACRITICS = /\p{Diacritic}/gu;
const WORDS = /[^\p{L}\p{N}]+/u;
const PLACEHOLDER = /\{\{\s*([\w-]+)\s*\}\}/g;
const WHOLE_PLACEHOLDER = /^\{\{\s*([\w-]+)\s*\}\}$/;
const TRAILING_SLASH = /\/+$/;
const REF_PATTERN = /^c\d+$/;

const specCache = new Map<string, Promise<PublishedBehaviorSpec | null>>();

let sharedAgent: AgentInstance | undefined;

export function normalize(text: string): string {
  return text.normalize("NFD").replace(DIACRITICS, "").toLowerCase();
}

function wordsOf(text: string | undefined): string[] {
  return text ? normalize(text).split(WORDS).filter(Boolean) : [];
}

function namesMatch(query: string, text: string | undefined): boolean {
  const wanted = wordsOf(query);
  const have = wordsOf(text);
  if (wanted.length === 0 || have.length < wanted.length) {
    return false;
  }
  for (let i = 0; i <= have.length - wanted.length; i++) {
    if (wanted.every((word, offset) => have[i + offset] === word)) {
      return true;
    }
  }
  return false;
}

function subsetMatch(expected: unknown, actual: unknown): boolean {
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((item, i) => subsetMatch(item, actual[i]))
    );
  }
  if (expected && typeof expected === "object") {
    if (!actual || typeof actual !== "object") {
      return false;
    }
    return Object.entries(expected as Record<string, unknown>).every(
      ([key, value]) =>
        subsetMatch(value, (actual as Record<string, unknown>)[key])
    );
  }
  if (typeof expected === "string" && typeof actual === "string") {
    return normalize(expected) === normalize(actual);
  }
  return Object.is(expected, actual);
}

export function resolveInputs(
  behavior: Pick<PublishedBehavior, "inputs">,
  overrides: Record<string, unknown> = {}
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const [name, def] of Object.entries(behavior.inputs ?? {})) {
    const raw = overrides[name] ?? def.default;
    if (def.type === "number" && typeof raw === "string") {
      const parsed = Number(raw);
      values[name] = Number.isNaN(parsed) ? raw : parsed;
    } else if (def.type === "boolean" && typeof raw === "string") {
      values[name] = raw === "true";
    } else {
      values[name] = raw;
    }
  }
  return values;
}

function substitute<T>(value: T, inputs: Record<string, unknown>): T {
  if (typeof value === "string") {
    const whole = value.match(WHOLE_PLACEHOLDER);
    if (whole && whole[1] in inputs) {
      return inputs[whole[1]] as T;
    }
    return value.replace(PLACEHOLDER, (match, name: string) =>
      name in inputs ? String(inputs[name]) : match
    ) as T;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => substitute(entry, inputs)) as T;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, substitute(v, inputs)])
    ) as T;
  }
  return value;
}

function findSnapshotMatches(
  ref: string,
  snapshot: SnapshotEntry[],
  component?: string
): SnapshotEntry[] {
  const real = snapshot.filter(
    (entry) => entry.ref !== "more" && entry.ref !== "closed"
  );
  if (REF_PATTERN.test(ref)) {
    return real.filter((entry) => entry.ref === ref);
  }
  const parts = ref.split(">").map((part) => part.trim());
  const target = parts.pop() ?? ref;
  let matches = real.filter(
    (entry) =>
      namesMatch(target, entry.label) ||
      entry.component === normalize(target)
  );
  if (component) {
    matches = matches.filter((entry) => entry.component === component);
  }
  const exact = matches.filter(
    (entry) => entry.label && normalize(entry.label) === normalize(target)
  );
  if (exact.length > 0) {
    return exact;
  }
  const byKind = matches.filter(
    (entry) => entry.component === normalize(target)
  );
  return byKind.length > 0 ? byKind : matches;
}

function accessibleNameOf(el: Element): string {
  const ariaLabel = el.getAttribute("aria-label")?.trim();
  if (ariaLabel) {
    return ariaLabel;
  }
  return (
    el.getAttribute("alt") ??
    el.getAttribute("title") ??
    el.textContent ??
    ""
  ).trim();
}

function checkExpectation(
  expectation: BehaviorExpectation,
  snapshot: SnapshotEntry[],
  changes: ObservedChange[],
  actError?: string
): { message: string; ok: boolean } {
  if ("state" in expectation) {
    const component =
      typeof expectation.state.component === "string"
        ? expectation.state.component
        : undefined;
    const found = findSnapshotMatches(expectation.ref, snapshot, component);
    if (found.length === 0) {
      return { ok: false, message: `No component "${expectation.ref}"` };
    }
    const entry = found[0];
    const ok = subsetMatch(expectation.state, entry);
    const summary = Object.entries(expectation.state)
      .filter(([k]) => k !== "component")
      .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
      .join(", ");
    if (ok) {
      return { ok: true, message: summary || "ok" };
    }
    return {
      ok: false,
      message: `${entry.label ?? expectation.ref} did not match ${summary}`,
    };
  }
  if ("absent" in expectation) {
    const found = findSnapshotMatches(expectation.ref, snapshot).filter(
      (entry) => !("offPage" in entry && entry.offPage)
    );
    return found.length === 0
      ? { ok: true, message: `${expectation.ref} absent` }
      : { ok: false, message: `${expectation.ref} still present` };
  }
  if ("refused" in expectation) {
    if (!actError) {
      return {
        ok: false,
        message: `Expected refusal "${expectation.refused}", but step succeeded`,
      };
    }
    const ok = normalize(actError).includes(normalize(expectation.refused));
    return {
      ok,
      message: ok ? `refused: ${actError}` : `Unexpected error: ${actError}`,
    };
  }
  if ("change" in expectation) {
    const expected = expectation.change;
    const hit = changes.find(
      (change) =>
        change.key === expected.key &&
        (expected.ref === undefined ||
          change.ref === expected.ref ||
          namesMatch(expected.ref, change.label)) &&
        (expected.source === undefined || change.source === expected.source) &&
        (!("value" in expected) || subsetMatch(expected.value, change.value))
    );
    return hit
      ? { ok: true, message: `changed ${hit.key}` }
      : { ok: false, message: `No ${expected.key} change reported` };
  }
  const { selector, role, name, text, count = 1 } = expectation.dom;
  const pool = selector
    ? Array.from(document.querySelectorAll(selector))
    : Array.from(document.querySelectorAll("*"));
  const matched = pool.filter((el) => {
    if (role && el.getAttribute("role") !== role) {
      return false;
    }
    if (name && !namesMatch(name, accessibleNameOf(el))) {
      return false;
    }
    if (text && !normalize(el.textContent ?? "").includes(normalize(text))) {
      return false;
    }
    return true;
  });
  return matched.length >= count
    ? { ok: true, message: `dom matched (${matched.length})` }
    : { ok: false, message: `dom matched ${matched.length}/${count}` };
}

export function settle(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function fetchSpec(
  item: string,
  baseUrl: string
): Promise<PublishedBehaviorSpec | null> {
  const cleanBase = baseUrl.replace(TRAILING_SLASH, "");
  const url = `${cleanBase}/r/behaviors/${encodeURIComponent(item)}.json`;
  const cached = specCache.get(url);
  if (cached) {
    return cached;
  }
  const promise = fetch(url)
    .then(async (res) => {
      if (!res.ok) {
        return null;
      }
      return (await res.json()) as PublishedBehaviorSpec;
    })
    .catch(() => null);
  specCache.set(url, promise);
  return promise;
}

function mountedKinds(agent: AgentInstance): string[] {
  const kinds = new Set<string>();
  for (const entry of agent.snapshot()) {
    if (entry.ref !== "more" && entry.ref !== "closed" && entry.component) {
      kinds.add(entry.component);
    }
  }
  return [...kinds].sort();
}

function createBehaviorsApi(
  agent: AgentInstance,
  defaults: { baseUrl: string; items: string[] }
): UserBehaviorsApi {
  const get: UserBehaviorsApi["get"] = (item, opts) =>
    fetchSpec(item, opts?.baseUrl ?? defaults.baseUrl);

  const list: UserBehaviorsApi["list"] = async (opts) => {
    const baseUrl = opts?.baseUrl ?? defaults.baseUrl;
    const mounted = mountedKinds(agent);
    const mountedSet = new Set(mounted);
    const candidates = [
      ...new Set([...mounted, ...defaults.items, ...(opts?.items ?? [])]),
    ].sort();

    const specs = await Promise.all(
      candidates.map(async (item) => ({
        item,
        spec: await fetchSpec(item, baseUrl),
      }))
    );

    const items: BehaviorListItem[] = specs
      .filter((entry) => entry.spec !== null)
      .map(({ item, spec }) => ({
        item,
        mounted: mountedSet.has(item),
        behaviors: (spec as PublishedBehaviorSpec).behaviors
          .filter((b) => !b.ciOnly)
          .map((b) => ({
            id: b.id,
            title: b.title,
            intent: b.intent ?? "",
            needsPerson: b.needsPerson === true,
            ciOnly: b.ciOnly === true,
          })),
      }));

    return { mounted, items };
  };

  const run: UserBehaviorsApi["run"] = async (target, opts = {}) => {
    const [item, singleId] = target.split("/");
    const only = opts.only ?? (singleId ? [singleId] : undefined);
    const baseUrl = opts.baseUrl ?? defaults.baseUrl;
    const spec = opts.spec ?? (await fetchSpec(item, baseUrl));
    if (!spec) {
      throw new Error(`No published behaviors found for "${item}"`);
    }

    const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const behaviors = spec.behaviors.filter((b) => {
      if (b.ciOnly) {
        return false;
      }
      if (only && !only.includes(b.id)) {
        return false;
      }
      return true;
    });

    const results: BehaviorRunRow[] = [];
    let passed = 0;
    let failed = 0;
    let skipped = 0;

    for (const behavior of behaviors) {
      if (behavior.needsPerson) {
        skipped++;
        results.push({
          id: behavior.id,
          title: behavior.title,
          status: "skipped",
          message: "needs a person",
        });
        continue;
      }

      const inputs = resolveInputs(behavior, opts.inputs?.[behavior.id]);
      const steps = substitute(behavior.steps, inputs);
      const expectations = substitute(behavior.expect, inputs);
      const changes: ObservedChange[] = [];
      const unsubscribe = agent.subscribe((change) => {
        changes.push(change);
      });

      let actError: string | undefined;
      try {
        for (const step of steps) {
          const res = await agent.act({ steps: [step] });
          if (!res.ok) {
            const err = res.error as string | { message?: string } | undefined;
            actError =
              typeof err === "string" ? err : (err?.message ?? "Step failed");
            break;
          }
        }

        const expectsRefusal = expectations.some((e) => "refused" in e);
        if (actError && !expectsRefusal) {
          failed++;
          results.push({
            id: behavior.id,
            title: behavior.title,
            status: "failed",
            message: actError,
          });
          continue;
        }

        const deadline = Date.now() + timeoutMs;
        let checks: { message: string; ok: boolean }[] = [];
        while (true) {
          await settle();
          const snapshot = agent.snapshot();
          checks = expectations.map((e) =>
            checkExpectation(e, snapshot, changes, actError)
          );
          if (checks.every((c) => c.ok) || Date.now() >= deadline) {
            break;
          }
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
        }

        const firstFailure = checks.find((c) => !c.ok);
        if (firstFailure) {
          failed++;
          results.push({
            id: behavior.id,
            title: behavior.title,
            status: "failed",
            message: firstFailure.message,
          });
        } else {
          passed++;
          results.push({
            id: behavior.id,
            title: behavior.title,
            status: "passed",
            message: checks.map((c) => c.message).join("; ") || "ok",
          });
        }
      } finally {
        unsubscribe();
      }
    }

    return { item: spec.item, passed, failed, skipped, results };
  };

  return { get, list, run };
}

export function mountAgentBridge(options: AgentRuntimeOptions = {}): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  sharedAgent ??= createAgent();
  const baseUrl =
    options.behaviorsBaseUrl ??
    process.env.NEXT_PUBLIC_8BITCN_BEHAVIORS_URL ??
    DEFAULT_BASE_URL;
  const behaviors = createBehaviorsApi(sharedAgent, {
    baseUrl,
    items: options.items ?? [],
  });

  const globalRef = window as unknown as { __8bitcn?: User8bitcnGlobal };
  globalRef.__8bitcn ??= {};
  globalRef.__8bitcn.agent = sharedAgent;
  globalRef.__8bitcn.elementOf = elementOf;
  globalRef.__8bitcn.userBehaviors = behaviors;
  globalRef.__8bitcn.behaviors ??= behaviors;

  let unregisterWebMcp: (() => void) | undefined;
  if (
    options.webMcp !== false &&
    ("modelContext" in document || "modelContext" in navigator)
  ) {
    try {
      unregisterWebMcp = registerTools(sharedAgent, {
        allow: (step) => !step.confirm,
      });
    } catch {
      // Ignore if WebMCP is unavailable or partially implemented.
    }
  }

  return () => {
    unregisterWebMcp?.();
  };
}
