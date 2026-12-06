"use client";

import { useCallback, useSyncExternalStore } from "react";

// A choice the reader makes once and keeps across docs pages (package
// manager, UI library). Kept in localStorage; every block on the page that
// reads the same key updates together. Without storage (private windows,
// blocked site data) it falls back to the default and still works per page.

const CHANGE_EVENT = "8bitcn:stored-choice";

const memory = new Map<string, string>();

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage is unavailable: the in-memory value still syncs this page.
    memory.set(key, value);
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

export function useStoredChoice<T extends string>(
  key: string,
  options: readonly T[],
  fallback: T
): [T, (value: T) => void] {
  const getSnapshot = useCallback((): T => {
    const stored = read(key);
    return options.find((option) => option === stored) ?? fallback;
  }, [key, options, fallback]);

  const value = useSyncExternalStore(subscribe, getSnapshot, () => fallback);

  const setValue = useCallback((next: T) => write(key, next), [key]);

  return [value, setValue];
}
