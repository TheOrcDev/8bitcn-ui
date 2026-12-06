"use client";

import { useCallback, useSyncExternalStore } from "react";

// A choice the reader makes once and keeps across docs pages (package
// manager, UI library). Kept in localStorage; every block on the page that
// reads the same key updates together. Without storage (private windows,
// blocked site data, a full quota) it keeps the choice in memory and still
// works per page.

const CHANGE_EVENT = "8bitcn:stored-choice";

/** Choices storage refused to save. They win over what storage still holds. */
const memory = new Map<string, string>();

function read(key: string): string | null {
  const unsaved = memory.get(key);
  if (unsaved !== undefined) {
    return unsaved;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    // Storage refused it (unavailable, or reads work but the quota is full):
    // the in-memory value still syncs this page.
    memory.set(key, value);
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
}

function subscribe(onChange: () => void) {
  // Another tab saved a newer choice: let it replace the unsaved one.
  const onStorage = (event: StorageEvent) => {
    if (event.key === null) {
      memory.clear();
    } else {
      memory.delete(event.key);
    }
    onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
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
