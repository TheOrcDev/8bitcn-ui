import type { Pattern } from "@ui-sdk/core/testing";
import type { AgentComponent, AgentStep } from "@ui-sdk/react/agent";

/** ARIA and keyboard patterns `checkPattern` knows. */
export type PatternName = Pattern;

export type { AgentComponent, AgentStep } from "@ui-sdk/react/agent";

/** One file per registry item: `behaviors/<item>.behaviors.ts`. */
export interface BehaviorSpec {
  /** Behaviors, run in order. Each may depend on the state the previous one left. */
  behaviors: Behavior[];
  /** Registry item name, such as `"dialog"`. Must match the file name. */
  item: string;
  /** `ComponentPreview` `name` the behaviors run in. Defaults to `item`. */
  preview?: string;
}

export type BehaviorInputType = "string" | "number" | "boolean";

export interface BehaviorInput {
  default: unknown;
  enum?: unknown[];
  type: BehaviorInputType;
}

export interface Behavior {
  /** Keyboard and ARIA checks that only run in CI (`checkPattern`). Hidden in the player. */
  ciOnly?: boolean;
  /** Checked after the steps, against `agent.snapshot()` and the preview's DOM. */
  expect: Expectation[];
  /** Stable id, such as `"open"` or `"type-name"`. Unique within the file. */
  id: string;
  /** Typed inputs, substituted into `{{name}}` placeholders in steps and expectations. */
  inputs?: Record<string, BehaviorInput>;
  /** One line for agents: what a user achieves with this behavior. */
  intent: string;
  /** Targets carry `data-agent-confirm`: the player shows "needs a person" and skips it. */
  needsPerson?: boolean;
  /**
   * For `ciOnly` behaviors: run `checkPattern` from `@ui-sdk/core/testing` on
   * the component `ref` names (or the whole preview) after the steps.
   */
  pattern?: { name: PatternName; ref?: string };
  /**
   * Title of the `ComponentPreview` this behavior runs in, when a docs page
   * has several previews with the same `name`. Defaults to the first one.
   */
  previewTitle?: string;
  /** UI SDK `act()` steps, sent one at a time. `{{input}}` placeholders allowed. */
  steps: AgentStep[];
  /** Label shown in the player. */
  title: string;
}

export interface DomQuery {
  /** Minimum number of matching elements. Defaults to 1. */
  count?: number;
  /** Accessible name (aria-label, aria-labelledby or text) the element must have. */
  name?: string;
  /** ARIA role, explicit or implicit for common tags. */
  role?: string;
  /** CSS selector, scoped to the preview. */
  selector?: string;
  /** Text the element must contain (case-insensitive). */
  text?: string;
}

export type Expectation =
  /** Subset match against the snapshot entry, such as `{ open: true }`. */
  | { ref: string; state: Partial<AgentComponent> }
  /** The component is not on the page, or only remembered (`offPage`). */
  | { ref: string; absent: true }
  /** A step must fail with an error that contains this text. */
  | { ref: string; refused: string }
  /** A change was reported through `subscribe` while the steps ran. */
  | {
      change: {
        key: string;
        ref?: string;
        source?: "agent" | string;
        value?: unknown;
      };
    }
  /** Render check against the preview's DOM, for static items (Q4). */
  | { dom: DomQuery };

export type BehaviorStatus = "passed" | "failed" | "skipped";

export interface ExpectationResult {
  actual?: unknown;
  expected: unknown;
  message: string;
  ok: boolean;
}

export interface BehaviorResult {
  /** Expectation-level detail, for the expanded row in the player. */
  checks: ExpectationResult[];
  durationMs: number;
  id: string;
  /** One-line result: `open: true`, or the bridge's own error. */
  message: string;
  status: BehaviorStatus;
  title: string;
}

export interface SpecResult {
  failed: number;
  item: string;
  passed: number;
  preview: string;
  previewTitle: string;
  results: BehaviorResult[];
  skipped: number;
}

export type Agent = ReturnType<
  typeof import("@ui-sdk/react/agent").createAgent
>;
export type ActResult = Awaited<ReturnType<Agent["act"]>>;
