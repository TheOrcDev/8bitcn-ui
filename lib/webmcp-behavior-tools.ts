import { behaviorItems, behaviorLoaders } from "@/behaviors";
import { behaviorsFor } from "@/lib/behaviors/run";
import type { Behavior, BehaviorSpec } from "@/lib/behaviors/types";
import {
  behaviorFlags,
  describeExpectation,
  describeStep,
} from "@/lib/behaviors-describe";

// WebMCP tools for the 8bitcn behaviors on a docs page. They sit next to
// UI SDK's own snapshot/query/act tools (registerTools) and go through
// window.__8bitcn.behaviors, the same hook CI and the ▶ Test player use.

/** The part of WebMCP's `document.modelContext` these tools use. */
export interface ModelContext {
  registerTool: (
    tool: BehaviorTool,
    options?: { signal?: AbortSignal }
  ) => Promise<void>;
}

export interface BehaviorTool {
  annotations: {
    consequentialHint?: boolean;
    readOnlyHint?: boolean;
    untrustedContentHint?: boolean;
  };
  description: string;
  execute: (input: Record<string, unknown>) => Promise<unknown>;
  inputSchema: Record<string, unknown>;
  name: string;
}

async function loadSpec(name: string): Promise<BehaviorSpec | undefined> {
  const preview = behaviorItems[name] ?? name;
  const load = behaviorLoaders[preview];
  return load ? (await load()).default : undefined;
}

function summary(behavior: Behavior) {
  return {
    id: behavior.id,
    title: behavior.title,
    intent: behavior.intent,
    inputs: behavior.inputs ?? {},
    expected: behavior.expect.map(describeExpectation),
    needsPerson: behavior.needsPerson === true,
    ciOnly: behavior.ciOnly === true,
    ...(behavior.previewTitle ? { previewTitle: behavior.previewTitle } : {}),
  };
}

function hook() {
  const behaviors = window.__8bitcn?.behaviors;
  if (!behaviors) {
    throw new Error(
      "This page has no behaviors player. Open a component or block docs page with a Test button."
    );
  }
  return behaviors;
}

function errorResult(thrown: unknown) {
  return { error: thrown instanceof Error ? thrown.message : String(thrown) };
}

function stringList(value: unknown): string[] | undefined {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : undefined;
}

const listBehaviors: BehaviorTool = {
  name: "list_behaviors",
  description:
    "Lists the 8bitcn component previews on this docs page that have behaviors, and each behavior: id, intent, inputs, expected results, and whether it needs a person or only runs in CI. Every published item is at /r/behaviors.json.",
  inputSchema: { type: "object", properties: {} },
  annotations: { readOnlyHint: true },
  execute: async () => {
    try {
      const previews = await Promise.all(
        hook()
          .list()
          .map(async (preview) => {
            const spec = await loadSpec(preview.name);
            // The player's own rule: behaviors without a previewTitle run in
            // the first preview with this name only.
            const behaviors = spec
              ? behaviorsFor(
                  spec,
                  { first: preview.index === 0, title: preview.title },
                  { includeCiOnly: true }
                )
              : [];
            return {
              ...preview,
              item: spec?.item ?? preview.name,
              behaviors: behaviors.map(summary),
            };
          })
      );
      return {
        page: window.location.pathname,
        previews,
        index: "/r/behaviors.json",
      };
    } catch (thrown) {
      return errorResult(thrown);
    }
  },
};

const getBehaviors: BehaviorTool = {
  name: "get_behaviors",
  description:
    "Returns one item's behaviors with their UI SDK act() steps, so you can replay a behavior yourself with act and check the expected results against snapshot. The same data is published at /r/behaviors/<item>.json.",
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: 'Registry item or preview name, such as "badge".',
      },
    },
    required: ["name"],
  },
  annotations: { readOnlyHint: true },
  execute: async (input) => {
    const name = String(input.name ?? "");
    const spec = await loadSpec(name);
    if (!spec) {
      return { error: `No behaviors for "${name}". See /r/behaviors.json.` };
    }
    return {
      item: spec.item,
      preview: spec.preview ?? spec.item,
      behaviors: spec.behaviors.map((behavior) => ({
        ...summary(behavior),
        steps: behavior.steps,
        stepsText: behavior.steps.map(describeStep),
        flags: behaviorFlags(behavior),
      })),
    };
  },
};

const runBehavior: BehaviorTool = {
  name: "run_behavior",
  description:
    "Plays a preview's behaviors on this page through the real Test player and returns pass, fail or skipped per behavior with the bridge's messages. Behaviors run in order and share state. Behaviors that need a person are skipped. Only changes the docs preview.",
  inputSchema: {
    type: "object",
    properties: {
      name: {
        type: "string",
        description: "Preview name from list_behaviors.",
      },
      title: {
        type: "string",
        description:
          "Preview title, when the page has several previews with this name.",
      },
      index: {
        type: "integer",
        minimum: 0,
        description: "Which preview with this name, in page order (default 0).",
      },
      only: {
        type: "array",
        items: { type: "string" },
        description: "Run only these behavior ids.",
      },
    },
    required: ["name"],
  },
  // Page text (labels) can appear in the bridge's messages.
  annotations: { untrustedContentHint: true },
  execute: async (input) => {
    try {
      return await hook().run(String(input.name ?? ""), {
        index: typeof input.index === "number" ? input.index : undefined,
        only: stringList(input.only),
        title: typeof input.title === "string" ? input.title : undefined,
      });
    } catch (thrown) {
      return errorResult(thrown);
    }
  },
};

export const behaviorTools: BehaviorTool[] = [
  listBehaviors,
  getBehaviors,
  runBehavior,
];
