import { defineBehaviors } from "@/lib/behaviors/define";
import type {
  Agent,
  AgentComponent,
  AgentStep,
  Behavior,
  BehaviorSpec,
} from "@/lib/behaviors/types";

export function renderPreview(html: string): Element {
  document.body.innerHTML = `<div data-behavior-preview="x"><section id="root" aria-label="Preview">${html}</section></div>`;
  return document.getElementById("root") as Element;
}

export const byId = (id: string) => document.getElementById(id) as HTMLElement;

export function createFakeAgent(
  snapshot: AgentComponent[] | (() => AgentComponent[]),
  onStep?: (step: AgentStep) => unknown
): Agent {
  const readSnapshot =
    typeof snapshot === "function" ? snapshot : () => snapshot;
  return {
    snapshot: readSnapshot,
    subscribe: () => () => undefined,
    act: ({ steps: [step] }: { steps: AgentStep[] }) => {
      const result = onStep?.(step);
      const error = typeof result === "string" ? result : undefined;
      return Promise.resolve(
        error
          ? {
              ok: false,
              error: { step: 0, message: error },
              steps: [],
              values: {},
              appeared: [],
            }
          : {
              ok: true,
              steps: [{ step: 0, ref: step.ref }],
              values: {},
              appeared: [],
            }
      );
    },
  } as unknown as Agent;
}

export function specOf(item: string, ...behaviors: Behavior[]): BehaviorSpec {
  return defineBehaviors({ item, behaviors });
}
