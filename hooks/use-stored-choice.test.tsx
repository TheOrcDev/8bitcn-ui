import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useStoredChoice } from "@/hooks/use-stored-choice";

const OPTIONS = ["pnpm", "npm", "yarn"] as const;

// jsdom's opaque origin has no localStorage: give each test a real Storage.
class MemoryStorage implements Storage {
  readonly #items = new Map<string, string>();
  get length() {
    return this.#items.size;
  }
  clear() {
    this.#items.clear();
  }
  getItem(key: string) {
    return this.#items.get(key) ?? null;
  }
  key(index: number) {
    return [...this.#items.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.#items.delete(key);
  }
  setItem(key: string, value: string) {
    this.#items.set(key, String(value));
  }
}

let storage: MemoryStorage;
let key = 0;

/** A fresh key per test: the hook's in-memory fallback is module state. */
function nextKey() {
  key += 1;
  return `test-choice-${key}`;
}

function quotaError() {
  return new DOMException("The quota has been exceeded.", "QuotaExceededError");
}

beforeEach(() => {
  storage = new MemoryStorage();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: storage,
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("useStoredChoice", () => {
  it("saves the choice to localStorage", () => {
    const name = nextKey();
    const { result } = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));

    act(() => result.current[1]("npm"));

    expect(result.current[0]).toBe("npm");
    expect(storage.getItem(name)).toBe("npm");
  });

  it("keeps the choice when setItem throws but getItem works", () => {
    const name = nextKey();
    storage.setItem(name, "yarn");
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaError();
    });
    const { result } = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));
    expect(result.current[0]).toBe("yarn");

    act(() => result.current[1]("npm"));

    expect(result.current[0]).toBe("npm");
    expect(storage.getItem(name)).toBe("yarn");
  });

  it("updates every reader of the key on the page", () => {
    const name = nextKey();
    vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaError();
    });
    const first = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));
    const second = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));

    act(() => first.result.current[1]("yarn"));

    expect(second.result.current[0]).toBe("yarn");
  });

  it("works without any storage", () => {
    const name = nextKey();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    const { result } = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));
    expect(result.current[0]).toBe("pnpm");

    act(() => result.current[1]("npm"));

    expect(result.current[0]).toBe("npm");
  });

  it("lets a saved choice from another tab replace an unsaved one", () => {
    const name = nextKey();
    const setItem = vi.spyOn(storage, "setItem").mockImplementation(() => {
      throw quotaError();
    });
    const { result } = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));
    act(() => result.current[1]("npm"));
    expect(result.current[0]).toBe("npm");

    setItem.mockRestore();
    storage.setItem(name, "yarn");
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: name }));
    });

    expect(result.current[0]).toBe("yarn");
  });
});
