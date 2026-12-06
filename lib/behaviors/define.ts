import type { Behavior, BehaviorSpec, Expectation } from "./types";

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PLACEHOLDER_PATTERN = /\{\{\s*([\w-]+)\s*\}\}/g;
const STEP_KEYS = new Set(["ref", "action", "args"]);

export class BehaviorSpecError extends Error {
  constructor(item: string, message: string) {
    super(`behaviors/${item}.behaviors.ts: ${message}`);
    this.name = "BehaviorSpecError";
  }
}

function placeholdersIn(value: unknown, found: Set<string>) {
  if (typeof value === "string") {
    for (const match of value.matchAll(PLACEHOLDER_PATTERN)) {
      found.add(match[1]);
    }
  } else if (Array.isArray(value)) {
    for (const entry of value) {
      placeholdersIn(entry, found);
    }
  } else if (value && typeof value === "object") {
    for (const entry of Object.values(value)) {
      placeholdersIn(entry, found);
    }
  }
}

function expectationKinds(expectation: Expectation) {
  return ["state", "absent", "refused", "change", "dom"].filter(
    (key) => key in expectation
  );
}

function checkBehavior(item: string, behavior: Behavior, ids: Set<string>) {
  const where = `behavior "${behavior.id}"`;

  if (!ID_PATTERN.test(behavior.id)) {
    throw new BehaviorSpecError(
      item,
      `${where}: id must be kebab-case, like "type-name"`
    );
  }
  if (ids.has(behavior.id)) {
    throw new BehaviorSpecError(item, `${where}: duplicate id`);
  }
  ids.add(behavior.id);

  if (!(behavior.title.trim() && behavior.intent.trim())) {
    throw new BehaviorSpecError(item, `${where}: needs a title and an intent`);
  }

  behavior.steps.forEach((step, index) => {
    const extra = Object.keys(step).filter((key) => !STEP_KEYS.has(key));
    if (extra.length > 0) {
      throw new BehaviorSpecError(
        item,
        `${where}: steps[${index}] has ${extra.join(", ")}; a step is { ref, action, args }`
      );
    }
    if (!(step.ref && step.action)) {
      throw new BehaviorSpecError(
        item,
        `${where}: steps[${index}] needs a ref and an action`
      );
    }
  });

  for (const expectation of behavior.expect) {
    const kinds = expectationKinds(expectation);
    if (kinds.length !== 1) {
      throw new BehaviorSpecError(
        item,
        `${where}: each expectation needs exactly one of state, absent, refused, change or dom`
      );
    }
    const count = "dom" in expectation ? expectation.dom.count : undefined;
    if (count !== undefined && !(Number.isInteger(count) && count >= 1)) {
      throw new BehaviorSpecError(
        item,
        `${where}: dom.count is the minimum number of matches, a whole number of at least 1`
      );
    }
  }

  if (
    !behavior.ciOnly &&
    behavior.steps.length === 0 &&
    behavior.expect.length === 0
  ) {
    throw new BehaviorSpecError(
      item,
      `${where}: has no steps and no expectations`
    );
  }

  const used = new Set<string>();
  placeholdersIn(behavior.steps, used);
  placeholdersIn(behavior.expect, used);
  placeholdersIn(behavior.previewTitle, used);
  for (const name of used) {
    if (!behavior.inputs?.[name]) {
      throw new BehaviorSpecError(
        item,
        `${where}: uses {{${name}}} but declares no input "${name}"`
      );
    }
  }
}

/**
 * Declares an item's behaviors. Validates the shape eagerly so a broken file
 * fails `pnpm test` and the build instead of the docs player.
 */
export function defineBehaviors(spec: BehaviorSpec): BehaviorSpec {
  if (!ID_PATTERN.test(spec.item)) {
    throw new BehaviorSpecError(
      spec.item || "unknown",
      "item must be a registry name"
    );
  }
  if (spec.behaviors.length === 0) {
    throw new BehaviorSpecError(spec.item, "declares no behaviors");
  }

  const ids = new Set<string>();
  for (const behavior of spec.behaviors) {
    checkBehavior(spec.item, behavior, ids);
  }

  return spec;
}
