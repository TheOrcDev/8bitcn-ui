"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  clearVisualAttrs,
  FOCUS_ATTR,
  type Gesture,
  HOVER_ATTR,
  holdAttr,
  installInteractionMirror,
  inViewport,
  isDisabled,
  isPointable,
  PRESS_ATTR,
  pointOn,
} from "@/lib/behaviors/visuals";
import { cn } from "@/lib/utils";

/** How long the pointer takes to reach its target. */
const POINTER_TRAVEL_MS = 350;
/** How long `point` waits for an element still arriving (10 × 50 ms). */
const LAND_TRIES = 10;
const LAND_POLL_MS = 50;
/** How long a press holds the control's pressed look (plan: 150–250 ms). */
const PRESS_HOLD_MS = 200;
/** Pause after a press before the step's change lands, like a mouse-up. */
const PRESS_RELEASE_MS = 60;
/** Upper bound for a smooth scroll to finish. */
const SCROLL_WAIT_MS = 450;
const RING_PAD = 6;

interface Ring {
  height: number;
  label: string;
  left: number;
  top: number;
  width: number;
}

interface Pointer {
  down: boolean;
  /** False for the first frame, so the pointer appears without sliding in. */
  moving: boolean;
  x: number;
  y: number;
}

interface Session {
  focus?: () => void;
  hover?: () => void;
  id: number;
  label: string;
  root: Element;
  target: Element | null;
  unmirror: () => void;
}

// The pointer as pixel art: B is the outline, F the fill.
const POINTER_ROWS = [
  "B",
  "BB",
  "BFB",
  "BFFB",
  "BFFFB",
  "BFFFFB",
  "BFFFFFB",
  "BFFFFFFB",
  "BFFFFFFFB",
  "BFFFFFFFFB",
  "BFFFFFFFFFB",
  "BFFFFFFBBBBB",
  "BFFFBFFB",
  "BFFBBFFB",
  "BFB..BFFB",
  "BB...BFFB",
  "B.....BFFB",
  "......BFFB",
  ".......BB",
] as const;

const POINTER_PIXELS = POINTER_ROWS.flatMap((row, y) =>
  Array.from(row, (cell, x) => ({ cell, x, y })).filter(
    ({ cell }) => cell === "B" || cell === "F"
  )
);

/** Pixels that pop out around the tip on a press. */
const BURST = [
  { x: -9, y: -3 },
  { x: -3, y: -9 },
  { x: 5, y: -7 },
  { x: -8, y: 5 },
] as const;

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true }
    );
  });
}

/** The dashed ring around `element`, kept inside the viewport. */
function ringAround(element: Element, label: string): Ring {
  const box = element.getBoundingClientRect();
  const view = element.ownerDocument.defaultView;
  const maxRight = view?.innerWidth ?? box.right + RING_PAD;
  const maxBottom = view?.innerHeight ?? box.bottom + RING_PAD;
  const left = Math.max(0, box.left - RING_PAD);
  const top = Math.max(0, box.top - RING_PAD);
  const right = Math.min(maxRight, box.right + RING_PAD);
  const bottom = Math.min(maxBottom, box.bottom + RING_PAD);
  return {
    label,
    left,
    top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

/** Scrolls `element` into view when it isn't, and waits for it to settle. */
async function reveal(
  element: Element,
  reducedMotion: boolean,
  signal: AbortSignal
) {
  if (inViewport(element)) {
    return;
  }
  element.scrollIntoView({
    block: "center",
    inline: "nearest",
    behavior: reducedMotion ? "instant" : "smooth",
  });
  if (reducedMotion) {
    return;
  }
  await new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer);
      window.removeEventListener("scrollend", done);
      resolve();
    };
    const timer = setTimeout(done, SCROLL_WAIT_MS);
    window.addEventListener("scrollend", done, { once: true });
  });
  if (signal.aborted) {
    throw signal.reason;
  }
}

/**
 * The player's "person doing it" layer: a pixel pointer and a ring that sit
 * in the top layer (above open dialogs and selects, which UI SDK shows as
 * popovers), and the data attributes that give a control its own hover,
 * pressed and focus looks. Each run gets a session; `end` takes everything
 * off the page.
 */
export function useStepVisuals(reducedMotion: boolean) {
  const [ring, setRing] = useState<Ring | null>(null);
  const [pointer, setPointer] = useState<Pointer | null>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const pointerRef = useRef<Pointer | null>(null);
  const nextId = useRef(0);

  const updatePointer = useCallback((next: Pointer | null) => {
    pointerRef.current = next;
    setPointer(next);
  }, []);

  /** Puts the layer above any popup opened since it was last shown. */
  const raise = useCallback(() => {
    const layer = layerRef.current;
    if (!layer || typeof layer.showPopover !== "function") {
      return;
    }
    if (layer.matches(":popover-open")) {
      layer.hidePopover();
    }
    layer.showPopover();
  }, []);

  const end = useCallback(
    (id?: number) => {
      const session = sessionRef.current;
      if (!session || (id !== undefined && session.id !== id)) {
        return;
      }
      sessionRef.current = null;
      session.hover?.();
      session.focus?.();
      session.unmirror();
      clearVisualAttrs(document);
      setRing(null);
      updatePointer(null);
      const layer = layerRef.current;
      if (layer?.matches(":popover-open")) {
        layer.hidePopover();
      }
    },
    [updatePointer]
  );

  /** Starts a run's visuals in `root`. Returns the id `end` takes. */
  const begin = useCallback(
    (root: Element) => {
      end();
      nextId.current += 1;
      sessionRef.current = {
        id: nextId.current,
        label: "",
        root,
        target: null,
        unmirror: installInteractionMirror(document),
      };
      return nextId.current;
    },
    [end]
  );

  /**
   * Scrolls to `element`, rings it and moves the pointer onto it (hovering
   * it), or clears both when the step has nothing on the page to point at.
   */
  const point = useCallback(
    async (element: Element | null, label: string, signal: AbortSignal) => {
      const session = sessionRef.current;
      if (!session) {
        return;
      }
      session.hover?.();
      session.hover = undefined;
      session.focus?.();
      session.focus = undefined;
      session.target = element;
      session.label = label;
      // Never ring a 0×0 or off-page element (a copy a layout hides). One
      // that's still arriving (a sheet sliding in, a section opening) gets a
      // moment to land first.
      for (
        let tries = 0;
        tries < LAND_TRIES && element?.isConnected && !isPointable(element);
        tries++
      ) {
        await wait(LAND_POLL_MS, signal);
      }
      if (!(isPointable(element) && sessionRef.current === session)) {
        setRing(null);
        return;
      }
      await reveal(element, reducedMotion, signal);
      raise();
      setRing(ringAround(element, label));
      session.hover = holdAttr(element, HOVER_ATTR, session.root);
      if (reducedMotion) {
        return;
      }
      const tip = pointOn(element);
      const current = pointerRef.current;
      if (current) {
        updatePointer({ ...tip, down: false, moving: true });
        return;
      }
      // First step: appear below the target, then glide up to it.
      const stage = session.root.getBoundingClientRect();
      updatePointer({
        x: tip.x,
        y: Math.min(stage.bottom - 24, tip.y + 80),
        down: false,
        moving: false,
      });
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (sessionRef.current === session) {
            updatePointer({ ...tip, down: false, moving: true });
          }
        })
      );
    },
    [raise, reducedMotion, updatePointer]
  );

  const press = useCallback(
    async (element: Element, signal: AbortSignal) => {
      const session = sessionRef.current;
      if (!session) {
        return;
      }
      if (session.target !== element) {
        await point(element, session.label, signal);
        if (!reducedMotion) {
          await wait(POINTER_TRAVEL_MS, signal);
        }
      }
      raise();
      // A disabled control has no pressed look: only the pointer clicks.
      const release = isDisabled(element)
        ? () => undefined
        : holdAttr(element, PRESS_ATTR, session.root);
      const tip = pointerRef.current;
      if (tip) {
        updatePointer({ ...tip, down: true });
      }
      try {
        await wait(PRESS_HOLD_MS, signal);
      } finally {
        release();
        const up = pointerRef.current;
        if (up && sessionRef.current === session) {
          updatePointer({ ...up, down: false });
        }
      }
      await wait(PRESS_RELEASE_MS, signal);
    },
    [point, raise, reducedMotion, updatePointer]
  );

  /** Acts out a step's gestures; a focus look stays until the next step. */
  const perform = useCallback(
    async (gestures: Gesture[], signal: AbortSignal) => {
      for (const gesture of gestures) {
        const session = sessionRef.current;
        if (!session) {
          return;
        }
        if (gesture.kind === "press") {
          await press(gesture.element, signal);
        } else if (gesture.kind === "focus") {
          if (session.target !== gesture.element) {
            await point(gesture.element, session.label, signal);
          }
          session.focus = holdAttr(gesture.element, FOCUS_ATTR, session.root);
        }
      }
    },
    [point, press]
  );

  // Keep the ring and pointer on their target while the page scrolls.
  useEffect(() => {
    let frame = 0;
    const follow = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const session = sessionRef.current;
        if (!session?.target?.isConnected) {
          return;
        }
        setRing(ringAround(session.target, session.label));
        const current = pointerRef.current;
        if (current) {
          updatePointer({
            ...current,
            ...pointOn(session.target),
            moving: false,
          });
        }
      });
    };
    window.addEventListener("scroll", follow, { capture: true, passive: true });
    window.addEventListener("resize", follow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", follow, { capture: true });
      window.removeEventListener("resize", follow);
    };
  }, [updatePointer]);

  useEffect(() => () => end(), [end]);

  const overlay = (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 m-0 size-full max-h-none max-w-none overflow-visible border-0 bg-transparent p-0"
      data-agent-hidden
      data-behavior-overlay
      popover="manual"
      ref={layerRef}
    >
      {ring ? (
        <div
          className={cn(
            "absolute border-2 border-primary border-dashed",
            reducedMotion ? "" : "transition-all duration-300 ease-out"
          )}
          data-behavior-outline
          style={{
            left: ring.left,
            top: ring.top,
            width: ring.width,
            height: ring.height,
          }}
        >
          <span className="retro absolute -top-6 left-0 whitespace-nowrap bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground">
            {ring.label}
          </span>
        </div>
      ) : null}
      {pointer ? <PixelPointer pointer={pointer} /> : null}
    </div>
  );

  return { begin, end, overlay, perform, point };
}

function PixelPointer({ pointer }: { pointer: Pointer }) {
  return (
    <div
      className={cn(
        "absolute top-0 left-0",
        pointer.moving && "transition-transform duration-[350ms] ease-in-out"
      )}
      data-behavior-pointer
      data-down={pointer.down ? "" : undefined}
      style={{ transform: `translate(${pointer.x}px, ${pointer.y}px)` }}
    >
      {BURST.map(({ x, y }) => (
        <span
          className={cn(
            "absolute size-1.5 bg-primary transition-opacity duration-100",
            pointer.down ? "opacity-100" : "opacity-0"
          )}
          key={`${x}:${y}`}
          style={{ left: x, top: y }}
        />
      ))}
      <svg
        className={cn(
          "block drop-shadow-[2px_2px_0_rgb(0_0_0/0.25)] transition-transform duration-75",
          pointer.down && "translate-x-px translate-y-0.5 scale-90"
        )}
        height={38}
        shapeRendering="crispEdges"
        viewBox="0 0 12 19"
        width={24}
      >
        <title>Pointer</title>
        {POINTER_PIXELS.map(({ cell, x, y }) => (
          <rect
            className={cell === "B" ? "fill-foreground" : "fill-background"}
            height={1}
            key={`${x}:${y}`}
            width={1}
            x={x}
            y={y}
          />
        ))}
      </svg>
    </div>
  );
}
