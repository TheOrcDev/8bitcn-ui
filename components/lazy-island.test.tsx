import { act, cleanup, waitFor } from "@testing-library/react";
import { useState } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetPageActivityForTests } from "@/lib/page-activity";

import { defineIsland, LazyIsland } from "./lazy-island";

function Demo() {
  const [count, setCount] = useState(0);
  return (
    <div className="column">
      <input aria-label="Name" />
      <button onClick={() => setCount((value) => value + 1)} type="button">
        Clicked {count}
      </button>
    </div>
  );
}

// What the server renders for <LazyIsland name="demo"> around <Demo />.
const SERVER_HTML =
  '<div class="contents" data-island="demo"><!--$--><div class="column"><input aria-label="Name"/><button type="button">Clicked <!-- -->0</button></div><!--/$--></div>';

let container: HTMLDivElement;
let root: Root | undefined;
let idleCallbacks: IdleRequestCallback[] = [];

function hydrate(load: () => Promise<typeof Demo>) {
  const island = defineIsland(load);
  if (!container.hasChildNodes()) {
    container.innerHTML = SERVER_HTML;
  }
  act(() => {
    root = hydrateRoot(container, <LazyIsland island={island} name="demo" />);
  });
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  class Observer {
    disconnect = vi.fn();
    observe = vi.fn();
    takeRecords = vi.fn();
    unobserve = vi.fn();
  }
  vi.stubGlobal("IntersectionObserver", Observer);
  vi.stubGlobal("requestIdleCallback", (idle: IdleRequestCallback) => {
    idleCallbacks.push(idle);
    return idleCallbacks.length;
  });
  vi.stubGlobal("cancelIdleCallback", vi.fn());
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  container.remove();
  cleanup();
  idleCallbacks = [];
  resetPageActivityForTests();
  vi.unstubAllGlobals();
});

describe("LazyIsland", () => {
  it("keeps the server HTML without loading the chunk during hydration", () => {
    const load = vi.fn(() => Promise.resolve(Demo));
    container.innerHTML = SERVER_HTML;
    const before = container.innerHTML;
    const serverColumn = container.querySelector(".column");
    hydrate(load);
    expect(container.innerHTML).toBe(before);
    expect(container.querySelector(".column")).toBe(serverColumn);
    expect(load).not.toHaveBeenCalled();
  });

  it("swaps in the live component on first interaction and replays the click", async () => {
    const load = vi.fn(() => Promise.resolve(Demo));
    hydrate(load);
    const serverButton = container.querySelector("button");
    serverButton?.dispatchEvent(new Event("pointerover", { bubbles: true }));
    serverButton?.click();
    expect(load).toHaveBeenCalledOnce();

    await waitFor(() =>
      expect(container.querySelector("button")).not.toBe(serverButton)
    );
    expect(container.querySelector("button")?.textContent).toBe("Clicked 1");
    expect(container.querySelectorAll(".column")).toHaveLength(1);
  });

  it("moves focus to the live element when focus started the swap", async () => {
    hydrate(() => Promise.resolve(Demo));
    const serverInput = container.querySelector("input");
    serverInput?.focus();
    await waitFor(() =>
      expect(container.querySelector("input")).not.toBe(serverInput)
    );
    expect(document.activeElement).toBe(container.querySelector("input"));
  });

  it("activates an on-screen island once the page is idle", async () => {
    const load = vi.fn(() => Promise.resolve(Demo));
    hydrate(load);
    const column = container.querySelector(".column");
    if (column) {
      column.getBoundingClientRect = () =>
        ({ top: 10, bottom: 300, left: 0, right: 300 }) as DOMRect;
    }
    expect(load).not.toHaveBeenCalled();
    act(() => {
      for (const idle of idleCallbacks.splice(0)) {
        idle({ didTimeout: false, timeRemaining: () => 50 });
      }
    });
    expect(load).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(container.querySelector(".column")).not.toBe(column)
    );
  });
});
