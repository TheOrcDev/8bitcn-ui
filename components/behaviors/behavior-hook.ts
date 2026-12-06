import type { LazyAgent } from "@/lib/behaviors/agent-stub";
import type { Agent, SpecResult } from "@/lib/behaviors/types";

export interface PlayOptions {
  /** Run `ciOnly` behaviors too. */
  includeCiOnly?: boolean;
  /** No delays, no typing, no outline animation (CI and outside agents). */
  instant?: boolean;
  /** Only these behavior ids. */
  only?: string[];
  /** Pause after each behavior (the player's ⏭ Step). */
  step?: boolean;
  /**
   * Act each step out like a person: scroll to it, move a pixel pointer onto
   * it, show the control's pressed or focus look. Defaults to on for the
   * ▶ Test button and Replay, off for `instant` runs (`run()`, CI).
   */
  visual?: boolean;
}

export interface PreviewController {
  element: HTMLElement;
  name: string;
  play: (options?: PlayOptions) => Promise<SpecResult>;
  title: string;
}

export interface RunRequest extends PlayOptions {
  /** Which preview with this name, in page order. Defaults to 0. */
  index?: number;
  /** Pick the preview by its title instead of its index. */
  title?: string;
}

export interface BehaviorsHook {
  /** Previews on this page that have behaviors. */
  list: () => { index: number; name: string; title: string }[];
  /** Plays a preview's behaviors in the real player and returns the results. */
  run: (name: string, request?: RunRequest) => Promise<SpecResult>;
}

declare global {
  interface Window {
    __8bitcn?: {
      /** The UI SDK agent, or a stub that loads it on first use (agent-stub.ts). */
      agent?: Agent | LazyAgent;
      behaviors?: BehaviorsHook;
    };
  }
}

const controllers = new Set<PreviewController>();

function inPageOrder(list: PreviewController[]) {
  if (typeof document === "undefined") {
    return list;
  }
  const order = Array.from(
    document.querySelectorAll("[data-behavior-preview]")
  );
  return list.sort(
    (a, b) => order.indexOf(a.element) - order.indexOf(b.element)
  );
}

function previewsNamed(name: string) {
  return inPageOrder([...controllers].filter((c) => c.name === name));
}

const hook: BehaviorsHook = {
  list: () => {
    const counts = new Map<string, number>();
    return inPageOrder([...controllers]).map(({ name, title }) => {
      const index = counts.get(name) ?? 0;
      counts.set(name, index + 1);
      return { index, name, title };
    });
  },
  run: (name, request = {}) => {
    const { index = 0, title, ...options } = request;
    const matches = previewsNamed(name);
    const target = title
      ? matches.find((c) => c.title === title)
      : matches.at(index);
    if (!target) {
      return Promise.reject(
        new Error(
          `No preview "${name}"${title ? ` titled "${title}"` : ""} with behaviors on this page`
        )
      );
    }
    target.element.scrollIntoView({ block: "center" });
    return target.play({ instant: true, ...options });
  },
};

export function installBehaviorsHook() {
  if (typeof window === "undefined") {
    return;
  }
  window.__8bitcn ??= {};
  window.__8bitcn.behaviors ??= hook;
}

export function registerPreview(controller: PreviewController) {
  installBehaviorsHook();
  controllers.add(controller);
  return () => {
    controllers.delete(controller);
  };
}

/** Whether `element` is the first preview with this name on the page. */
export function isFirstPreview(name: string, element: Element) {
  const first = Array.from(
    element.ownerDocument.querySelectorAll<HTMLElement>(
      "[data-behavior-preview]"
    )
  ).find((preview) => preview.dataset.behaviorPreview === name);
  return first === element;
}
