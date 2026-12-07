import { afterEach, beforeEach, vi } from "vitest";

export const createRect = (
  x: number,
  y: number,
  w: number,
  h: number
): DOMRect => ({
  bottom: y + h,
  height: h,
  left: x,
  right: x + w,
  top: y,
  width: w,
  x,
  y,
  toJSON: () => ({}),
});

export function mockRect(
  el: Element,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  Object.defineProperty(el, "getBoundingClientRect", {
    configurable: true,
    value: () => createRect(x, y, w, h),
  });
}

/**
 * jsdom lays nothing out. Elements get a 40×40 box at (10, 10) (or `defaultBox`),
 * unless they say otherwise: `data-box="left,top,width,height"`.
 */
export function installDataBoxRects(defaultBox = "10,10,40,40"): void {
  const realRect = Element.prototype.getBoundingClientRect;
  beforeEach(() => {
    Element.prototype.getBoundingClientRect = function rect(this: Element) {
      const [x, y, w, h] = (
        this.closest("[data-box]")?.getAttribute("data-box") ?? defaultBox
      )
        .split(",")
        .map(Number);
      return createRect(x, y, w, h);
    };
  });
  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    document.body.innerHTML = "";
  });
}

export function stubMatchMedia(matches = false, media = ""): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(
      (query?: string) =>
        ({
          addEventListener: vi.fn(),
          dispatchEvent: vi.fn(),
          matches,
          media: media || query || "",
          onchange: null,
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList
    )
  );
}

export const createCanvasContext = (): CanvasRenderingContext2D =>
  ({
    arc: vi.fn(),
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    imageSmoothingEnabled: true,
    lineWidth: 1,
    restore: vi.fn(),
    save: vi.fn(),
    setTransform: vi.fn(),
    strokeRect: vi.fn(),
  }) as unknown as CanvasRenderingContext2D;

export function stubCanvasContext(
  context: CanvasRenderingContext2D | null = createCanvasContext()
): CanvasRenderingContext2D | null {
  Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
    configurable: true,
    value: vi.fn(() => context),
  });
  return context;
}

export interface RafHarness {
  readonly frames: Map<number, FrameRequestCallback>;
  runNextFrame: (timestamp: number) => void;
}

export function stubRaf(): RafHarness {
  const frames = new Map<number, FrameRequestCallback>();
  let nextId = 0;
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((cb: FrameRequestCallback) => {
      nextId += 1;
      frames.set(nextId, cb);
      return nextId;
    })
  );
  vi.stubGlobal(
    "cancelAnimationFrame",
    vi.fn((id: number) => frames.delete(id))
  );
  return {
    frames,
    runNextFrame(timestamp: number) {
      const next = frames.entries().next().value as
        | [number, FrameRequestCallback]
        | undefined;
      if (!next) {
        throw new Error("Expected a scheduled animation frame");
      }
      frames.delete(next[0]);
      next[1](timestamp);
    },
  };
}

export class MemoryStorage implements Storage {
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

export function installLocalStorage(): MemoryStorage {
  const storage = new MemoryStorage();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: storage,
  });
  return storage;
}

export function stubIntersectionObserver() {
  const callbacks: IntersectionObserverCallback[] = [];
  const observed: Element[] = [];
  const disconnect = vi.fn();
  const observe = vi.fn((el: Element) => {
    observed.push(el);
  });
  class Observer {
    constructor(cb: IntersectionObserverCallback) {
      callbacks.push(cb);
    }
    disconnect = disconnect;
    observe = observe;
    takeRecords = vi.fn();
    unobserve = vi.fn();
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  return {
    disconnect,
    observe,
    observed,
    triggerAll(isIntersecting = true) {
      for (const cb of callbacks) {
        cb(
          [{ isIntersecting } as IntersectionObserverEntry],
          {} as IntersectionObserver
        );
      }
    },
  };
}

export function stubIdleCallback() {
  const callbacks: IdleRequestCallback[] = [];
  vi.stubGlobal("requestIdleCallback", (idle: IdleRequestCallback) => {
    callbacks.push(idle);
    return callbacks.length;
  });
  vi.stubGlobal("cancelIdleCallback", vi.fn());
  return {
    runAll() {
      for (const idle of callbacks.splice(0)) {
        idle({ didTimeout: false, timeRemaining: () => 50 });
      }
    },
  };
}
