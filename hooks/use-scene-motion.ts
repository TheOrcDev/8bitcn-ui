"use client";

import { useSyncExternalStore } from "react";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const getReducedMotion = () => window.matchMedia(REDUCED_MOTION).matches;
const getTabVisible = () => document.visibilityState === "visible";
// The server and the hydrating render assume stillness: reduced motion on,
// tab hidden. The real values arrive right after hydration.
const still = () => true;
const hidden = () => false;

/** Whether a 404 scene may move: the visitor's motion setting and tab visibility. */
export function useSceneMotion() {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    still
  );
  const tabVisible = useSyncExternalStore(
    subscribeVisibility,
    getTabVisible,
    hidden
  );
  return { reducedMotion, tabVisible };
}
