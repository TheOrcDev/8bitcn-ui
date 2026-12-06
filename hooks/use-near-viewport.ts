"use client";

import { useEffect, useRef, useState } from "react";

import {
  hasScrolled,
  isInViewport,
  whenPageIdle,
  whenScrolled,
} from "@/lib/page-activity";

/**
 * Calls `onNear` once the element is worth loading:
 * - after the visitor scrolls, when it comes within `rootMargin` of the viewport;
 * - before any scroll, only if it's really on screen, and only once the page
 *   is idle.
 *
 * A wide margin alone fires at once on a phone (800 px is taller than the
 * hero), which pulled every deferred section into the first load.
 */
export function observeNearViewport(
  element: Element,
  rootMargin: string,
  onNear: () => void
) {
  if (typeof window.IntersectionObserver === "undefined") {
    onNear();
    return () => {
      // Nothing to clean up.
    };
  }

  let done = false;
  let withinMargin = false;
  let idle = false;

  const cleanups: (() => void)[] = [];
  const stop = () => {
    done = true;
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
  const check = () => {
    if (done) {
      return;
    }
    const near =
      (withinMargin && hasScrolled()) || (idle && isInViewport(element));
    if (near) {
      stop();
      onNear();
    }
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      withinMargin = Boolean(entry?.isIntersecting);
      check();
    },
    { rootMargin }
  );
  observer.observe(element);
  cleanups.push(() => observer.disconnect());
  cleanups.push(whenScrolled(check));
  cleanups.push(
    whenPageIdle(() => {
      idle = true;
      check();
    })
  );

  return () => {
    if (!done) {
      stop();
    }
  };
}

export function useNearViewport<T extends Element = HTMLDivElement>(
  rootMargin: string
) {
  const ref = useRef<T>(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || isNearViewport) {
      return;
    }
    return observeNearViewport(element, rootMargin, () =>
      setIsNearViewport(true)
    );
  }, [isNearViewport, rootMargin]);

  return { isNearViewport, ref };
}
