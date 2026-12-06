import type {
  AgentStep,
  Behavior,
  BehaviorInput,
  DomQuery,
  Expectation,
} from "@/lib/behaviors/types";

// Plain-English lines for a behaviors file. Shared by the docs "Behaviors"
// section and scripts/behaviors-publish.mjs, so the page and the published
// JSON describe a behavior with the same words.

function show(value: unknown): string {
  if (typeof value === "string") {
    return `"${value}"`;
  }
  return JSON.stringify(value) ?? String(value);
}

function showState(state: Record<string, unknown>): string {
  return Object.entries(state)
    .map(([key, value]) => `${key} = ${show(value)}`)
    .join(", ");
}

function describeDom(dom: DomQuery): string {
  const count = dom.count ?? 1;
  const what = [
    dom.selector ?? "an element",
    dom.role ? `with role ${show(dom.role)}` : "",
    dom.name ? `named ${show(dom.name)}` : "",
    dom.text ? `containing ${show(dom.text)}` : "",
  ]
    .filter(Boolean)
    .join(" ");
  const quantity = count === 1 ? "" : `at least ${count} × `;
  return `The preview shows ${quantity}${what}`;
}

/** One line for an expectation: what has to be true after the steps. */
export function describeExpectation(expectation: Expectation): string {
  if ("state" in expectation) {
    return `${show(expectation.ref)} has ${showState(expectation.state)}`;
  }
  if ("absent" in expectation) {
    return `${show(expectation.ref)} is no longer on the page`;
  }
  if ("refused" in expectation) {
    return `The bridge refuses the step on ${show(expectation.ref)} with ${show(expectation.refused)}`;
  }
  if ("change" in expectation) {
    const { key, ref, source, value } = expectation.change;
    const parts = [
      `A ${key} change is reported`,
      ref ? `on ${show(ref)}` : "",
      value === undefined ? "" : `to ${show(value)}`,
      source ? `from ${source}` : "",
    ];
    return parts.filter(Boolean).join(" ");
  }
  return describeDom(expectation.dom);
}

/** One line for a step, in the shape an agent sends it: `Ref · action(args)`. */
export function describeStep(step: AgentStep): string {
  const args = (step.args ?? []).map(show).join(", ");
  return `${step.ref} · ${step.action}(${args})`;
}

/** One line for a typed input: `name: string = "Hyrule"`. */
export function describeInput(name: string, input: BehaviorInput): string {
  const choices = input.enum
    ? ` (one of ${input.enum.map(show).join(", ")})`
    : "";
  return `${name}: ${input.type} = ${show(input.default)}${choices}`;
}

/** The flags a reader or an agent needs before replaying a behavior. */
export function behaviorFlags(behavior: Behavior): string[] {
  const flags: string[] = [];
  if (behavior.needsPerson) {
    flags.push("needs a person");
  }
  if (behavior.ciOnly) {
    flags.push(
      behavior.pattern ? `CI only: ${behavior.pattern.name} pattern` : "CI only"
    );
  }
  return flags;
}
