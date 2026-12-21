const WAKE_EVENTS = [
  "focusin",
  "keydown",
  "pointerdown",
  "touchstart",
  "wheel",
] as const;

const OPTIONS = { capture: true, passive: true } as const;

/**
 * Calls `onWake` on any key, press, touch, wheel, focus move or real pointer
 * movement anywhere on the page. Nothing is prevented, so Tab and every
 * other key keep their meaning. Returns a function that stops listening.
 */
export function onWakeInput(onWake: () => void): () => void {
  const onPointerMove = (event: PointerEvent) => {
    // Browsers send zero-distance moves when the page changes under a still
    // pointer; those are not the visitor.
    if (event.movementX !== 0 || event.movementY !== 0) {
      onWake();
    }
  };
  for (const type of WAKE_EVENTS) {
    window.addEventListener(type, onWake, OPTIONS);
  }
  window.addEventListener("pointermove", onPointerMove, OPTIONS);
  return () => {
    for (const type of WAKE_EVENTS) {
      window.removeEventListener(type, onWake, OPTIONS);
    }
    window.removeEventListener("pointermove", onPointerMove, OPTIONS);
  };
}
