import { getBridge } from "@/lib/behaviors/agent";
import schemas from "@/lib/behaviors/agent-tool-schemas.json";
import type { BehaviorTool, ModelContext } from "@/lib/webmcp-behavior-tools";

// UI SDK's own WebMCP tools (snapshot, query, act) without loading the agent
// bridge up front (decision Q22). They're registered with the names and
// schemas UI SDK uses (agent-tool-schemas.json, a copy of `agentTools` that
// a unit test keeps in sync), and the first call loads the bridge. Each call
// then goes through the tool `registerTools` builds, so UI SDK's own `allow`
// check (here: never a step on a data-agent-confirm control) still decides.

type Execute = (
  input: Record<string, unknown>,
  context?: { signal?: AbortSignal }
) => Promise<unknown>;

interface RealTool {
  execute: Execute;
  name: string;
}

let realTools: Promise<Map<string, RealTool>> | undefined;

/**
 * Loads the bridge and collects the tools `registerTools` would register,
 * without registering them: the lazy tools below stay the registered ones.
 */
function loadRealTools(): Promise<Map<string, RealTool>> {
  realTools ??= Promise.all([getBridge(), import("@ui-sdk/react/agent")]).then(
    ([bridge, { registerTools }]) => {
      const document = globalThis.document as Document & {
        modelContext?: ModelContext;
      };
      const captured = new Map<string, RealTool>();
      const collect: ModelContext = {
        registerTool: (tool) => {
          captured.set(tool.name, tool);
          return Promise.resolve();
        },
      };
      // registerTools registers on document.modelContext: point it at the
      // collector for this one synchronous call.
      const descriptor = Object.getOwnPropertyDescriptor(
        document,
        "modelContext"
      );
      Object.defineProperty(document, "modelContext", {
        configurable: true,
        value: collect,
      });
      try {
        registerTools(bridge.agent, { allow: (step) => !step.confirm });
      } finally {
        if (descriptor) {
          Object.defineProperty(document, "modelContext", descriptor);
        } else {
          Reflect.deleteProperty(document, "modelContext");
        }
      }
      return captured;
    },
    (error: unknown) => {
      realTools = undefined;
      throw error;
    }
  );
  return realTools;
}

function messageOf(thrown: unknown) {
  return thrown instanceof Error ? thrown.message : String(thrown);
}

/** snapshot, query and act, loading the bridge on their first call. */
export const bridgeTools: BehaviorTool[] = schemas.map((schema) => ({
  name: schema.name,
  description: schema.description,
  inputSchema: schema.inputSchema,
  // The same hints registerTools gives them.
  annotations: {
    readOnlyHint: schema.name === "snapshot",
    untrustedContentHint: true,
    consequentialHint: schema.name === "act",
  },
  execute: async (input, context?: { signal?: AbortSignal }) => {
    try {
      const tool = (await loadRealTools()).get(schema.name);
      if (!tool) {
        throw new Error(`UI SDK has no ${schema.name} tool`);
      }
      return await tool.execute(input, context);
    } catch (thrown) {
      // A failed call answers in the shape registerTools uses.
      const message = messageOf(thrown);
      return schema.name === "act"
        ? { ok: false, error: { step: 0, message } }
        : { error: message };
    }
  },
}));
