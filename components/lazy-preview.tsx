"use client";

import {
  type ComponentProps,
  type RefObject,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { type PreviewModule, previewLoaders } from "@/previews";

// The stage of a ComponentPreview whose body (previews/<id>.js) loads on
// demand.
//
// The server renders the body into the HTML as usual. On the first page load
// the browser keeps that HTML untouched (it isn't hydrated) and fetches the
// preview's chunk only once the stage is near the viewport, or when something
// needs it live (the ▶ Test player); then the stage renders it. After a
// client-side navigation there is no server HTML, so it loads right away.
//
// No Suspense boundary on purpose: while prerendering, a boundary queues its
// fallback as a separate task, and when a preview reads the clock (calendar,
// date picker) Next aborts the prerender, which turns the page's whole MDX
// body into a dynamic hole. Without one the page prerenders as before.

const NEAR_VIEWPORT = "300px 0px";
const isServer = typeof window === "undefined";

interface Entry {
  listeners: Set<(module: PreviewModule) => void>;
  load: () => Promise<PreviewModule>;
  markReady: () => void;
  module: PreviewModule | null;
  ready: Promise<void>;
}

const entries = new Map<string, Entry>();

const missing: PreviewModule = {
  default() {
    return null;
  },
};

function entryFor(id: string): Entry {
  const existing = entries.get(id);
  if (existing) {
    return existing;
  }
  let markReady: () => void = () => undefined;
  const ready = new Promise<void>((resolve) => {
    markReady = resolve;
  });
  let pending: Promise<PreviewModule> | null = null;
  const entry: Entry = {
    listeners: new Set(),
    load: () => {
      pending ??= (previewLoaders[id]?.() ?? Promise.resolve(missing)).then(
        (module) => {
          if (module === missing && process.env.NODE_ENV !== "production") {
            console.error(
              `No preview module for "${id}"; run pnpm previews:index`
            );
          }
          entry.module = module;
          for (const listener of entry.listeners) {
            listener(module);
          }
          return module;
        }
      );
      return pending;
    },
    markReady,
    module: null,
    ready,
  };
  entries.set(id, entry);
  return entry;
}

/** On the server `@/previews` is previews/server.ts: its loaders are sync. */
function serverModule(id: string): PreviewModule {
  let module = missing;
  previewLoaders[id]?.().then((loaded) => {
    module = loaded;
  });
  return module;
}

/** Loads the preview now; resolves once its stage renders it live. */
export function loadPreview(id: string): Promise<void> {
  const entry = entryFor(id);
  entry.load();
  return entry.ready;
}

const subscribe = () => () => undefined;

/** True while React hydrates server HTML, false in a client render. */
function useIsHydrating() {
  return useSyncExternalStore(
    subscribe,
    () => false,
    () => true
  );
}

// The same object every render, so React leaves the server HTML alone.
const KEEP_SERVER_HTML = { __html: "" };

interface LazyStageProps
  extends Omit<
    ComponentProps<"div">,
    "children" | "dangerouslySetInnerHTML" | "id" | "ref"
  > {
  as?: "div" | "section";
  demote: boolean;
  /** Preview id (`components/button#0`). */
  id: string;
  stageRef?: RefObject<HTMLElement | null>;
}

export function LazyStage({
  as: Tag = "div",
  demote,
  id,
  stageRef,
  ...props
}: LazyStageProps) {
  const ownRef = useRef<HTMLElement>(null);
  const ref = stageRef ?? ownRef;
  const hydrating = useIsHydrating();
  // Whether this stage mounted over server HTML; fixed for its lifetime.
  const [fromServer] = useState(hydrating);
  const [module, setModule] = useState<PreviewModule | null>(() => {
    if (isServer) {
      return serverModule(id);
    }
    return hydrating ? null : entryFor(id).module;
  });

  useEffect(() => {
    if (module) {
      entryFor(id).markReady();
      return;
    }
    const entry = entryFor(id);
    entry.listeners.add(setModule);
    if (entry.module) {
      setModule(entry.module);
    }
    const stage = ref.current;
    if (!(fromServer && stage && "IntersectionObserver" in window)) {
      entry.load();
      return () => {
        entry.listeners.delete(setModule);
      };
    }
    const observer = new IntersectionObserver(
      (records) => {
        if (records.some((record) => record.isIntersecting)) {
          observer.disconnect();
          entry.load();
        }
      },
      { rootMargin: NEAR_VIEWPORT }
    );
    observer.observe(stage);
    return () => {
      observer.disconnect();
      entry.listeners.delete(setModule);
    };
  }, [fromServer, id, module, ref]);

  const stageProps = { ...props, ref: ref as RefObject<HTMLDivElement> };
  if (!module) {
    return (
      <Tag
        {...stageProps}
        // biome-ignore lint/security/noDangerouslySetInnerHtml: a constant empty string that keeps the server-rendered preview until it loads
        dangerouslySetInnerHTML={KEEP_SERVER_HTML}
        suppressHydrationWarning
      />
    );
  }
  const Preview = module.default;
  return (
    <Tag {...stageProps}>
      <Preview demote={demote} />
    </Tag>
  );
}
