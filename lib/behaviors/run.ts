import {
  describeDomQuery,
  type ElementOf,
  inputValues,
  isRef,
  type Located,
  locate,
  namesMatch,
  normalize,
  queryDom,
  subsetMatch,
  substitute,
} from "./match";
import type {
  ActResult,
  Agent,
  AgentComponent,
  AgentStep,
  Behavior,
  BehaviorResult,
  BehaviorSpec,
  Expectation,
  ExpectationResult,
  SpecResult,
} from "./types";

type ObservedChange = Parameters<Parameters<Agent["subscribe"]>[0]>[0];

export interface StepInfo {
  behavior: Behavior;
  /** Index of the behavior among the ones that run. */
  behaviorIndex: number;
  behaviorTotal: number;
  /** Element the step acts on, when it can be found before it runs. */
  element: Element | null;
  step: AgentStep;
  stepIndex: number;
}

export interface RunHooks {
  /** Called after each behavior with its result. */
  afterBehavior?: (result: BehaviorResult, index: number) => void;
  /** Called before each behavior, after the previous one settled. */
  beforeBehavior?: (behavior: Behavior, index: number) => Promise<void> | void;
  /**
   * Called before each step. The player moves its outline here, waits for the
   * speed delay and holds while paused. Throwing (or aborting) stops the run.
   */
  beforeStep?: (info: StepInfo) => Promise<void> | void;
  /** Called for each typed prefix when `typeDelayMs` is set. */
  onType?: (info: StepInfo, text: string) => void;
}

export interface RunOptions {
  agent: Agent;
  elementOf: ElementOf;
  /** How long expectations may take to hold after the last step. */
  expectTimeoutMs?: number;
  hooks?: RunHooks;
  /** Run `ciOnly` behaviors too (Playwright). The player leaves them out. */
  includeCiOnly?: boolean;
  /** Input overrides, keyed by behavior id. */
  inputs?: Record<string, Record<string, unknown>>;
  /** Only run these behavior ids, in spec order. */
  only?: string[];
  /** The `ComponentPreview` this run belongs to. */
  preview: { first: boolean; root: Element; title: string };
  signal?: AbortSignal;
  spec: BehaviorSpec;
  /** Type string `setValue` steps out one chunk at a time (player only). */
  typeDelayMs?: number;
}

const DEFAULT_EXPECT_TIMEOUT_MS = 1500;
const POLL_MS = 50;
const TYPE_CHUNKS = 10;

export class RunAborted extends Error {
  constructor() {
    super("Stopped");
    this.name = "RunAborted";
  }
}

export function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new RunAborted();
  }
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new RunAborted());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new RunAborted());
      },
      { once: true }
    );
  });
}

/** Waits for React to commit and the browser to lay out. */
export function settle() {
  return new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

/** Behaviors that belong to this preview, in spec order. */
export function behaviorsFor(
  spec: BehaviorSpec,
  preview: { first: boolean; title: string },
  { includeCiOnly = false, only }: { includeCiOnly?: boolean; only?: string[] }
) {
  return spec.behaviors.filter((behavior) => {
    if (behavior.ciOnly && !includeCiOnly) {
      return false;
    }
    if (only && !only.includes(behavior.id)) {
      return false;
    }
    return behavior.previewTitle
      ? normalize(behavior.previewTitle) === normalize(preview.title)
      : preview.first;
  });
}

/* --------------------------------------------------------------- scoping */

const PREVIEW_SELECTOR = "[data-behavior-preview]";

/** Whether `element` sits in a docs preview other than the one `root` is in. */
function inOtherPreview(element: Element | null | undefined, root: Element) {
  const preview = element?.closest(PREVIEW_SELECTOR);
  return Boolean(preview && preview !== root.closest(PREVIEW_SELECTOR));
}

/**
 * Locates `ref` inside the preview. Falls back to the rest of the page only
 * when exactly one component fits outside every other preview (a toast
 * region), so a preview never reads another preview's components.
 */
export function locateInPreview(
  ref: string,
  snapshot: AgentComponent[],
  elementOf: ElementOf,
  root: Element
): Located[] {
  const scoped = locate(ref, snapshot, elementOf, root);
  if (scoped.length > 0 || isRef(ref)) {
    return scoped;
  }
  const page = locate(ref, snapshot, elementOf).filter(
    ({ element }) => !inOtherPreview(element, root)
  );
  return page.length === 1 ? page : [];
}

/**
 * Rewrites a step's label to the concrete `c#` ref inside this preview, so
 * pages with several previews never clash. Names the runner can't pin down
 * (a button's text, an item behind a closed tab) go to the bridge as written.
 * A label that fits several components that all take the action is an
 * `error`: passing it on would let the bridge pick one outside the preview.
 */
export function scopeStep(
  step: AgentStep,
  snapshot: AgentComponent[],
  elementOf: ElementOf,
  root: Element
): { element: Element | null; error?: string; step: AgentStep } {
  if (isRef(step.ref)) {
    return { element: elementOf(step.ref) ?? null, step };
  }

  let found = locateInPreview(step.ref, snapshot, elementOf, root);
  if (found.length > 1) {
    const able = found.filter(({ entry }) =>
      entry.actions.includes(step.action)
    );
    found = able.length > 0 ? able : found;
  }
  // A press with an argument names an item ("status" in a menu), which a
  // plain button can't take: a menu labelled by its trigger is the one meant.
  if (found.length > 1 && step.action === "press" && step.args?.length) {
    const withItems = found.filter(({ entry }) => entry.component !== "button");
    found = withItems.length > 0 ? withItems : found;
  }
  if (found.length === 1) {
    return {
      element: found[0].element ?? null,
      step: { ...step, ref: found[0].entry.ref },
    };
  }
  if (found.length > 1) {
    return {
      element: null,
      error: `"${step.ref}" names ${found.length} components that take ${step.action}: ${found
        .map(({ entry }) => `${entry.ref} ${entry.label ?? entry.component}`)
        .join(", ")}`,
      step,
    };
  }

  return { element: buttonByText(root, step), step };
}

function buttonByText(root: Element, step: AgentStep) {
  if (step.action !== "press" && step.action !== "click") {
    return null;
  }
  const text = typeof step.args?.[0] === "string" ? step.args[0] : step.ref;
  return (
    queryDom(root, { selector: "button, [role='button'], a", name: text }).at(
      0
    ) ?? null
  );
}

/* ----------------------------------------------------------- expectations */

function stateOf(entry: AgentComponent, keys: string[]) {
  return Object.fromEntries(keys.map((key) => [key, entry[key]]));
}

function formatValue(value: unknown) {
  return typeof value === "string" ? `"${value}"` : JSON.stringify(value);
}

export function summarizeState(state: Record<string, unknown>) {
  return Object.entries(state)
    .filter(([key]) => key !== "component")
    .map(([key, value]) => `${key}: ${formatValue(value)}`)
    .join(", ");
}

interface CheckContext {
  actError?: string;
  /** The step that failed with `actError`: its ref as written and as sent. */
  actErrorStep?: { ref: string; sent: string };
  changes: ObservedChange[];
  elementOf: ElementOf;
  root: Element;
  snapshot: AgentComponent[];
}

function checkState(
  expectation: { ref: string; state: Partial<AgentComponent> },
  context: CheckContext
): ExpectationResult {
  const { ref, state } = expectation;
  let found = locateInPreview(
    ref,
    context.snapshot,
    context.elementOf,
    context.root
  );
  if (state.component) {
    found = found.filter(({ entry }) => entry.component === state.component);
  }
  if (found.length === 0) {
    return {
      ok: false,
      expected: state,
      message: `No component named "${ref}" in this preview`,
    };
  }
  if (found.length > 1) {
    return {
      ok: false,
      expected: state,
      actual: found.map(({ entry }) => `${entry.ref} ${entry.label ?? ""}`),
      message: `"${ref}" names ${found.length} components: ${found
        .map(({ entry }) => `${entry.ref} ${entry.label ?? entry.component}`)
        .join(", ")}`,
    };
  }

  const { entry } = found[0];
  const actual = stateOf(entry, Object.keys(state));
  const match = subsetMatch(state, entry);
  return match.ok
    ? { ok: true, expected: state, actual, message: summarizeState(state) }
    : {
        ok: false,
        expected: state,
        actual,
        message: `${entry.label ?? ref} (${entry.ref}): ${match.path} is ${formatValue(
          readPath(entry, match.path)
        )}, expected ${formatValue(readPath(state, match.path))}`,
      };
}

function readPath(value: unknown, path = "") {
  const keys = path
    .replace(/\[(\d+)\]/g, ".$1")
    .split(".")
    .filter(Boolean);
  let current: unknown = value;
  for (const key of keys) {
    if (!current || typeof current !== "object") {
      return;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function checkAbsent(ref: string, context: CheckContext): ExpectationResult {
  const found = locateInPreview(
    ref,
    context.snapshot,
    context.elementOf,
    context.root
  ).filter(({ entry }) => !entry.offPage);
  return found.length === 0
    ? { ok: true, expected: "absent", message: `${ref}: gone` }
    : {
        ok: false,
        expected: "absent",
        actual: found.map(({ entry }) => entry.ref),
        message: `${ref} is still on the page (${found[0].entry.ref})`,
      };
}

function checkRefused(
  expectation: { ref: string; refused: string },
  context: CheckContext
): ExpectationResult {
  if (!context.actError) {
    return {
      ok: false,
      expected: expectation.refused,
      message: `Expected a refusal ("${expectation.refused}"), but every step ran`,
    };
  }
  if (!refusedBy(expectation.ref, context)) {
    return {
      ok: false,
      expected: expectation.refused,
      actual: context.actError,
      message: `Expected ${expectation.ref} to refuse, but ${
        context.actErrorStep?.ref ?? "another step"
      } did: ${context.actError}`,
    };
  }
  const ok = normalize(context.actError).includes(
    normalize(expectation.refused)
  );
  return {
    ok,
    expected: expectation.refused,
    actual: context.actError,
    message: ok
      ? `refused: ${context.actError}`
      : `Refused with a different error: ${context.actError}`,
  };
}

/**
 * Whether the step that failed acted on the component `ref` names: the same
 * ref as written, or a label that resolves to the ref the step was sent to.
 */
function refusedBy(ref: string, context: CheckContext) {
  const step = context.actErrorStep;
  if (!step) {
    return false;
  }
  if (normalize(ref) === normalize(step.ref) || ref === step.sent) {
    return true;
  }
  return locateInPreview(
    ref,
    context.snapshot,
    context.elementOf,
    context.root
  ).some(({ entry }) => entry.ref === step.sent);
}

function checkChange(
  expected: { key: string; ref?: string; source?: string; value?: unknown },
  context: CheckContext
): ExpectationResult {
  const hit = context.changes.find(
    (change) =>
      change.key === expected.key &&
      (expected.ref === undefined ||
        change.ref === expected.ref ||
        namesMatch(expected.ref, change.label)) &&
      (expected.source === undefined || change.source === expected.source) &&
      (!("value" in expected) || subsetMatch(expected.value, change.value).ok)
  );
  return hit
    ? {
        ok: true,
        expected,
        actual: hit,
        message: `changed ${hit.key} to ${formatValue(hit.value)}`,
      }
    : {
        ok: false,
        expected,
        actual: context.changes.map(({ label, key, value }) => ({
          label,
          key,
          value,
        })),
        message: `No ${expected.key} change${expected.ref ? ` on ${expected.ref}` : ""} was reported`,
      };
}

function checkDom(
  query: Parameters<typeof queryDom>[1],
  context: CheckContext
): ExpectationResult {
  const count = query.count ?? 1;
  const found = queryDom(context.root, query);
  // "At least 0" would hold for anything; behaviors files can't say it.
  return count >= 1 && found.length >= count
    ? {
        ok: true,
        expected: query,
        actual: found.length,
        message: `found ${describeDomQuery(query)}`,
      }
    : {
        ok: false,
        expected: query,
        actual: found.length,
        message: `Found ${found.length} of ${count}: ${describeDomQuery(query)}`,
      };
}

export function checkExpectation(
  expectation: Expectation,
  context: CheckContext
): ExpectationResult {
  if ("state" in expectation) {
    return checkState(expectation, context);
  }
  if ("absent" in expectation) {
    return checkAbsent(expectation.ref, context);
  }
  if ("refused" in expectation) {
    return checkRefused(expectation, context);
  }
  if ("change" in expectation) {
    return checkChange(expectation.change, context);
  }
  return checkDom(expectation.dom, context);
}

/** Element an expectation points at, for the player's outline. */
export function expectationElement(
  expectation: Expectation,
  snapshot: AgentComponent[],
  elementOf: ElementOf,
  root: Element
): Element | null {
  if ("dom" in expectation) {
    const found = queryDom(root, expectation.dom);
    return (
      found.sort(
        (a, b) => (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0)
      )[0] ?? null
    );
  }
  if ("change" in expectation) {
    return null;
  }
  const [first] = locateInPreview(expectation.ref, snapshot, elementOf, root);
  return first?.element ?? null;
}

/* ------------------------------------------------------------------ steps */

async function typeOut(
  options: RunOptions,
  info: StepInfo,
  text: string
): Promise<void> {
  const delay = options.typeDelayMs ?? 0;
  const chunk = Math.max(1, Math.ceil(text.length / TYPE_CHUNKS));
  for (let end = chunk; end < text.length; end += chunk) {
    throwIfAborted(options.signal);
    const partial = text.slice(0, end);
    const result = await options.agent.act({
      steps: [{ ...info.step, args: [partial] }],
    });
    if (!result.ok) {
      return;
    }
    options.hooks?.onType?.(info, partial);
    await wait(delay, options.signal);
  }
}

async function runStep(
  options: RunOptions,
  info: StepInfo
): Promise<ActResult> {
  const value = info.step.args?.[0];
  if (
    options.typeDelayMs &&
    info.step.action === "setValue" &&
    info.step.args?.length === 1 &&
    typeof value === "string" &&
    value.length > 1
  ) {
    await typeOut(options, info, value);
  }
  return options.agent.act({ steps: [info.step] }, { signal: options.signal });
}

async function runPattern(
  behavior: Behavior,
  options: RunOptions
): Promise<ExpectationResult> {
  const pattern = behavior.pattern;
  if (!pattern) {
    return { ok: true, expected: null, message: "no pattern" };
  }
  const { root } = options.preview;
  let target: Element = root;
  if (pattern.ref) {
    const [found] = locateInPreview(
      pattern.ref,
      options.agent.snapshot(),
      options.elementOf,
      root
    );
    if (!found?.element) {
      return {
        ok: false,
        expected: pattern.name,
        message: `${pattern.name} pattern: no component named "${pattern.ref}" in this preview`,
      };
    }
    target = found.element;
  }
  try {
    const { checkPattern } = await import("@ui-sdk/core/testing");
    await checkPattern(target, pattern.name);
    return {
      ok: true,
      expected: pattern.name,
      message: `${pattern.name} pattern holds`,
    };
  } catch (error) {
    return {
      ok: false,
      expected: pattern.name,
      actual: String(error),
      message: `${pattern.name} pattern: ${(error as Error).message}`,
    };
  }
}

async function evaluate(
  behavior: Behavior,
  inputs: Record<string, unknown>,
  context: Omit<CheckContext, "snapshot">,
  options: RunOptions
): Promise<ExpectationResult[]> {
  const expectations = substitute(behavior.expect, inputs);
  const deadline =
    Date.now() + (options.expectTimeoutMs ?? DEFAULT_EXPECT_TIMEOUT_MS);
  let checks: ExpectationResult[] = [];

  // Poll until every expectation holds or the deadline passes, so a popup
  // that animates closed or a parent that commits late still counts.
  while (true) {
    await settle();
    const snapshot = options.agent.snapshot();
    checks = expectations.map((expectation) =>
      checkExpectation(expectation, { ...context, snapshot })
    );
    if (checks.every((check) => check.ok) || Date.now() >= deadline) {
      break;
    }
    await wait(POLL_MS, options.signal);
  }

  if (behavior.pattern && options.includeCiOnly) {
    checks.push(await runPattern(behavior, options));
  }
  return checks;
}

export async function runBehavior(
  behavior: Behavior,
  behaviorIndex: number,
  behaviorTotal: number,
  options: RunOptions
): Promise<BehaviorResult> {
  const started = Date.now();
  const base = { id: behavior.id, title: behavior.title };

  if (behavior.needsPerson) {
    return {
      ...base,
      status: "skipped",
      message: "needs a person",
      checks: [],
      durationMs: 0,
    };
  }

  const inputs = inputValues(behavior, options.inputs?.[behavior.id]);
  const steps = substitute(behavior.steps, inputs);
  const expectsRefusal = behavior.expect.some((e) => "refused" in e);
  const root = options.preview.root;
  const changes: ObservedChange[] = [];
  const unsubscribe = options.agent.subscribe((change) => {
    changes.push(change);
  });
  let actError: string | undefined;
  let actErrorStep: CheckContext["actErrorStep"];

  try {
    for (const [stepIndex, rawStep] of steps.entries()) {
      throwIfAborted(options.signal);
      await settle();
      const scoped = scopeStep(
        rawStep,
        options.agent.snapshot(),
        options.elementOf,
        root
      );
      // Ambiguous even where a refusal is expected: no step ran to refuse.
      if (scoped.error) {
        return {
          ...base,
          status: "failed",
          message: scoped.error,
          checks: [
            { ok: false, expected: "one component", message: scoped.error },
          ],
          durationMs: Date.now() - started,
        };
      }
      const info: StepInfo = {
        behavior,
        behaviorIndex,
        behaviorTotal,
        element: scoped.element,
        step: scoped.step,
        stepIndex,
      };
      await options.hooks?.beforeStep?.(info);
      throwIfAborted(options.signal);

      const result = await runStep(options, info);
      if (!result.ok) {
        actError = result.error?.message ?? "The step failed";
        actErrorStep = { ref: rawStep.ref, sent: scoped.step.ref };
        break;
      }
    }

    throwIfAborted(options.signal);

    if (actError && !expectsRefusal) {
      return {
        ...base,
        status: "failed",
        message: actError,
        checks: [{ ok: false, expected: "every step runs", message: actError }],
        durationMs: Date.now() - started,
      };
    }

    const checks = await evaluate(
      behavior,
      inputs,
      { actError, actErrorStep, changes, elementOf: options.elementOf, root },
      options
    );
    const failed = checks.find((check) => !check.ok);
    return {
      ...base,
      status: failed ? "failed" : "passed",
      message: failed
        ? failed.message
        : checks.map((check) => check.message).join(" · ") || "ran",
      checks,
      durationMs: Date.now() - started,
    };
  } finally {
    unsubscribe();
  }
}

/**
 * Runs a spec's behaviors in one preview. The docs player, Playwright and
 * outside agents all call this, so "the Test button passes" and "CI passes"
 * mean the same thing.
 */
export async function runBehaviors(options: RunOptions): Promise<SpecResult> {
  const { spec, preview } = options;
  const behaviors = behaviorsFor(spec, preview, options);
  const results: BehaviorResult[] = [];

  for (const [index, behavior] of behaviors.entries()) {
    throwIfAborted(options.signal);
    await options.hooks?.beforeBehavior?.(behavior, index);
    const result = await runBehavior(
      behavior,
      index,
      behaviors.length,
      options
    );
    results.push(result);
    options.hooks?.afterBehavior?.(result, index);
  }

  return {
    item: spec.item,
    preview: spec.preview ?? spec.item,
    previewTitle: preview.title,
    passed: results.filter((r) => r.status === "passed").length,
    failed: results.filter((r) => r.status === "failed").length,
    skipped: results.filter((r) => r.status === "skipped").length,
    results,
  };
}
