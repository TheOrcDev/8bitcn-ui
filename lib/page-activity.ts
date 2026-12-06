// Shared, page-wide signals for deferring client work until it can't compete
// with the first load: "the page is idle" and "the visitor has scrolled".

type Cancel = () => void;

const noop: Cancel = () => {
  // Nothing to cancel.
};

let scrolled = false;
const scrollListeners = new Set<() => void>();

function markScrolled() {
  if (scrolled) {
    return;
  }
  scrolled = true;
  window.removeEventListener("scroll", markScrolled);
  for (const listener of [...scrollListeners]) {
    listener();
  }
  scrollListeners.clear();
}

/** True once the window has scrolled (by the visitor or a restored position). */
export function hasScrolled() {
  return scrolled;
}

/** Calls `callback` once, on the first window scroll (or now, if one happened). */
export function whenScrolled(callback: () => void): Cancel {
  if (scrolled) {
    callback();
    return noop;
  }
  if (scrollListeners.size === 0) {
    window.addEventListener("scroll", markScrolled, { passive: true });
  }
  scrollListeners.add(callback);
  return () => {
    scrollListeners.delete(callback);
  };
}

/**
 * Calls `callback` once the page has loaded and the main thread is idle, so
 * deferred chunks never compete with the first paint or the LCP image.
 */
export function whenPageIdle(callback: () => void, timeout = 2000): Cancel {
  let idleHandle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const scheduleIdle = () => {
    if (typeof window.requestIdleCallback === "function") {
      idleHandle = window.requestIdleCallback(() => callback(), { timeout });
    } else {
      timer = setTimeout(callback, 200);
    }
  };

  if (document.readyState === "complete") {
    scheduleIdle();
  } else {
    window.addEventListener("load", scheduleIdle, { once: true });
  }

  return () => {
    window.removeEventListener("load", scheduleIdle);
    if (idleHandle !== undefined) {
      window.cancelIdleCallback(idleHandle);
    }
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  };
}

/** Whether any part of the element is inside the visible viewport right now. */
export function isInViewport(element: Element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < window.innerHeight &&
    rect.left < window.innerWidth
  );
}

/** Test helper: forget the first-scroll signal. */
export function resetPageActivityForTests() {
  scrolled = false;
  scrollListeners.clear();
}
