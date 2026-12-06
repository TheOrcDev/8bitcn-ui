"use client";

import {
  type ComponentType,
  type LazyExoticComponent,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { observeNearViewport } from "@/hooks/use-near-viewport";

/**
 * A static-first island: the server renders the component's HTML, the browser
 * keeps that HTML as is (no JS, no hydration), and the component's chunk only
 * loads when the island is used, or when it's on screen and the page is idle,
 * or when real scrolling brings it near. Then the live component replaces the
 * identical server HTML in one commit.
 */
export interface Island {
  Lazy: LazyExoticComponent<ComponentType>;
  preload: () => Promise<ComponentType>;
  /** The synchronously required component; set on the server only. */
  server?: ComponentType;
}

/**
 * `load` is the browser's lazy import. `serverComponent` is the same component
 * required synchronously, only on the server:
 *
 *   typeof window === "undefined" ? require("./x").X : undefined
 *
 * Next compiles `typeof window` to a constant, so the require is dropped from
 * browser bundles. A lazy import alone isn't enough on the server: the static
 * prerender stops before slow imports resolve and would bake the fallback
 * into the HTML.
 */
export function defineIsland(
  load: () => Promise<ComponentType>,
  serverComponent?: ComponentType
): Island {
  let loaded: ComponentType | undefined = serverComponent;
  let pending: Promise<ComponentType> | undefined;
  const preload = () => {
    pending ??= load().then(
      (component) => {
        loaded = component;
        return component;
      },
      (error: unknown) => {
        pending = undefined;
        throw error;
      }
    );
    return pending;
  };
  return {
    // Once loaded (always, on the server), resolve synchronously: React
    // renders a lazy component without suspending when its thenable settles
    // inside then(), so activation never flashes the fallback.
    Lazy: lazy(() => {
      const component = loaded;
      if (component) {
        const settled = {
          // biome-ignore lint/suspicious/noThenProperty: A synchronous thenable is the point; see above.
          then: (resolve: (module: { default: ComponentType }) => void) =>
            resolve({ default: component }),
        };
        return settled as unknown as Promise<{ default: ComponentType }>;
      }
      return preload().then((next) => ({ default: next }));
    }),
    preload,
    server: serverComponent,
  };
}

const INTERACTION_EVENTS = [
  "pointerover",
  "pointerdown",
  "touchstart",
  "focusin",
  "keydown",
] as const;

// Keeps the server HTML during hydration: React doesn't hydrate (or touch)
// the children of an element rendered with dangerouslySetInnerHTML.
const KEEP_SERVER_HTML = { __html: "" };

const subscribeNever = () => () => {
  // Nothing changes after hydration.
};
const onClient = () => true;
const onServer = () => false;

// Showcase widgets scroll themselves into view as they mount (e.g. a
// command list); swallow that while islands activate. Counted, because
// several islands can activate at once.
let scrollIntoViewLocks = 0;
let originalScrollIntoView: Element["scrollIntoView"] | undefined;

function lockScrollIntoView(ms: number) {
  if (scrollIntoViewLocks === 0) {
    originalScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = () => {
      // Suppressed while an island mounts.
    };
  }
  scrollIntoViewLocks += 1;
  setTimeout(() => {
    scrollIntoViewLocks -= 1;
    if (scrollIntoViewLocks === 0 && originalScrollIntoView) {
      Element.prototype.scrollIntoView = originalScrollIntoView;
      originalScrollIntoView = undefined;
    }
  }, ms);
}

function pathTo(root: Element, node: Element) {
  const path: number[] = [];
  let current: Element = node;
  while (current !== root) {
    const parent = current.parentElement;
    if (!parent) {
      return;
    }
    path.unshift(Array.prototype.indexOf.call(parent.children, current));
    current = parent;
  }
  return { path, tag: node.tagName };
}

function resolvePath(
  root: Element,
  target: { path: number[]; tag: string } | undefined
) {
  if (!target) {
    return;
  }
  let current: Element | undefined = root;
  for (const index of target.path) {
    current = current?.children[index];
  }
  return current?.tagName === target.tag && current instanceof HTMLElement
    ? current
    : undefined;
}

interface Replay {
  click?: { path: number[]; tag: string };
  focus?: { path: number[]; tag: string };
}

interface ScrollMark {
  current: { x: number; y: number } | null;
}

function recordScroll(mark: ScrollMark) {
  mark.current = { x: window.scrollX, y: window.scrollY };
}

function undoScroll(mark: ScrollMark) {
  const position = mark.current;
  if (
    position &&
    (window.scrollX !== position.x || window.scrollY !== position.y)
  ) {
    window.scrollTo(position.x, position.y);
  }
}

// Mounting widgets can scroll the page (scrollIntoView, focus()). The guards
// sit before and after the island's content, so each check spans exactly the
// widgets' own effects, in one synchronous pass: a visitor's scroll can't
// land in between, so only scrolling caused by the mount is undone.
function ScrollGuardStart({ mark }: { mark: ScrollMark }) {
  useLayoutEffect(() => {
    recordScroll(mark);
    lockScrollIntoView(600);
  }, [mark]);
  useEffect(() => recordScroll(mark), [mark]);
  return null;
}

function ScrollGuardEnd({ mark }: { mark: ScrollMark }) {
  useLayoutEffect(() => undoScroll(mark), [mark]);
  useEffect(() => undoScroll(mark), [mark]);
  return null;
}

interface LazyIslandProps {
  /** Shown while the chunk loads when there is no server HTML to keep. */
  fallback?: ReactNode;
  island: Island;
  /** Names the island in the DOM (`data-island`). */
  name: string;
  /** How close scrolling must bring the island before it loads. */
  rootMargin?: string;
}

export function LazyIsland({
  fallback = null,
  island,
  name,
  rootMargin = "600px 0px",
}: LazyIslandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isClient = useSyncExternalStore(subscribeNever, onClient, onServer);
  // Hydrating means the server HTML is already on screen; a client-side
  // navigation has none, so it renders the component straight away.
  const [hasServerHtml] = useState(!isClient);
  const [active, setActive] = useState(false);
  const replay = useRef<Replay>({});
  const scrollMark = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!(root && hasServerHtml) || active) {
      return;
    }
    let cancelled = false;
    let starting = false;

    const activate = () => {
      if (starting) {
        return;
      }
      starting = true;
      island.preload().then(
        () => {
          if (cancelled) {
            return;
          }
          const focused = document.activeElement;
          replay.current.focus =
            focused && root.contains(focused)
              ? pathTo(root, focused)
              : undefined;
          setActive(true);
        },
        () => {
          starting = false;
        }
      );
    };
    const rememberClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest("a[href]")) {
        replay.current.click = pathTo(root, target);
      }
    };

    for (const type of INTERACTION_EVENTS) {
      root.addEventListener(type, activate, { passive: true });
    }
    root.addEventListener("click", rememberClick, true);
    // display: contents has no box to observe; watch the first child.
    const stopObserving = observeNearViewport(
      root.firstElementChild ?? root,
      rootMargin,
      activate
    );

    return () => {
      cancelled = true;
      stopObserving();
      for (const type of INTERACTION_EVENTS) {
        root.removeEventListener(type, activate);
      }
      root.removeEventListener("click", rememberClick, true);
    };
  }, [active, hasServerHtml, island, rootMargin]);

  useEffect(() => {
    const root = ref.current;
    if (!(active && root)) {
      return;
    }
    const { click, focus } = replay.current;
    replay.current = {};
    resolvePath(root, focus)?.focus({ preventScroll: true });
    resolvePath(root, click)?.click();
  }, [active]);

  const content = (
    <Suspense fallback={fallback}>
      <ScrollGuardStart mark={scrollMark} />
      <island.Lazy />
      <ScrollGuardEnd mark={scrollMark} />
    </Suspense>
  );

  if (typeof window === "undefined") {
    // Rendered directly, outside any Suspense boundary: under Next's static
    // prerender a lazy element inside Suspense was left as a pending boundary
    // (fallback baked into the HTML) even when it resolved synchronously.
    const ServerComponent = island.server;
    return (
      <div className="contents" data-island={name}>
        {ServerComponent ? <ServerComponent /> : content}
      </div>
    );
  }
  if (hasServerHtml && !active) {
    return (
      <div
        className="contents"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: An empty string keeps the server-rendered children untouched until the island activates.
        dangerouslySetInnerHTML={KEEP_SERVER_HTML}
        data-island={name}
        ref={ref}
        suppressHydrationWarning
      />
    );
  }
  return (
    <div className="contents" data-island={name} ref={ref}>
      {content}
    </div>
  );
}
