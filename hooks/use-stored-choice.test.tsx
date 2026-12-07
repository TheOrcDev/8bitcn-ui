import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useStoredChoice } from "@/hooks/use-stored-choice";
import {
  installLocalStorage,
  type MemoryStorage,
} from "@/lib/test-fixtures/dom";

const OPTIONS = ["pnpm", "npm", "yarn"] as const;

let storage: MemoryStorage;
let key = 0;

function nextKey() {
  key += 1;
  return `test-choice-${key}`;
}

function throwQuotaOnSet() {
  return vi.spyOn(storage, "setItem").mockImplementation(() => {
    throw new DOMException(
      "The quota has been exceeded.",
      "QuotaExceededError"
    );
  });
}

beforeEach(() => {
  storage = installLocalStorage();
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
    throwQuotaOnSet();
    const { result } = renderHook(() => useStoredChoice(name, OPTIONS, "pnpm"));
    expect(result.current[0]).toBe("yarn");

    act(() => result.current[1]("npm"));
    expect(result.current[0]).toBe("npm");
    expect(storage.getItem(name)).toBe("yarn");
  });

  it("updates every reader of the key on the page", () => {
    const name = nextKey();
    throwQuotaOnSet();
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
    const setItem = throwQuotaOnSet();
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
