import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubIdleCallback, stubMatchMedia } from "@/lib/test-fixtures/dom";

import { Screensaver } from "./screensaver";
import { WakePanel } from "./wake-panel";

vi.mock("fumadocs-ui/contexts/search", () => ({
  useSearchContext: () => ({ open: false, setOpenSearch: vi.fn() }),
}));

const HEADING = /page not found/i;

let idle: ReturnType<typeof stubIdleCallback>;
let visibility: DocumentVisibilityState = "visible";

const panelProps = {
  actions: <a href="/">Home</a>,
  heading: <h1>404 · Page not found</h1>,
};

function renderPanel() {
  return render(<WakePanel {...panelProps} />);
}

const state = () =>
  document.querySelector("section[data-state]")?.getAttribute("data-state");
const balloon = () => document.querySelector(".cp-balloon");
const scene = () => document.querySelector<HTMLElement>("[data-scene]");

async function loadArt() {
  act(() => idle.runAll());
  await waitFor(() => expect(scene()).not.toBeNull());
}

function setVisibility(next: DocumentVisibilityState) {
  visibility = next;
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

beforeEach(() => {
  idle = stubIdleCallback();
  stubMatchMedia(false);
  visibility = "visible";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => visibility,
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("WakePanel", () => {
  it("renders the recovery panel before any art loads", () => {
    renderPanel();
    expect(state()).toBe("awake");
    expect(screen.getByRole("heading", { name: HEADING })).toBe(
      screen.getByText("404 · Page not found")
    );
    expect(screen.getByText("That address floated away.")).toBeTruthy();
    expect(scene()).toBeNull();
  });

  it("sleeps once the art is ready and wakes for good on a key", async () => {
    renderPanel();
    await loadArt();
    expect(state()).toBe("sleeping");
    expect(scene()?.dataset.running).toBe("true");
    // Tucked away, but still in the accessibility tree.
    expect(screen.getByRole("heading", { name: HEADING })).toBeTruthy();

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
    });
    expect(state()).toBe("awake");
    expect(scene()?.dataset.running).toBe("false");
    expect(balloon()).not.toBeNull();
  });

  it("never sleeps after input that came before the art", async () => {
    renderPanel();
    act(() => {
      window.dispatchEvent(new Event("pointerdown"));
    });
    await loadArt();
    expect(state()).toBe("awake");
    expect(scene()?.dataset.running).toBe("false");
  });

  it("shows the parked frame with the actions for reduced motion", async () => {
    stubMatchMedia(true);
    renderPanel();
    await loadArt();
    expect(state()).toBe("awake");
    expect(scene()?.dataset.running).toBe("false");
  });

  it("waits for a visible tab before loading, and pauses while hidden", async () => {
    visibility = "hidden";
    renderPanel();
    act(() => idle.runAll());
    expect(scene()).toBeNull();

    setVisibility("visible");
    await loadArt();
    expect(scene()?.dataset.running).toBe("true");

    setVisibility("hidden");
    expect(state()).toBe("sleeping");
    expect(scene()?.dataset.running).toBe("false");

    setVisibility("visible");
    expect(scene()?.dataset.running).toBe("true");
  });

  it("keeps revealed actions unpressable for a moment after waking", async () => {
    renderPanel();
    await loadArt();
    const panel = document.querySelector("[data-slot=wake-panel]");
    expect(panel?.className).toContain("pointer-events-none");

    vi.useFakeTimers();
    act(() => {
      window.dispatchEvent(new Event("touchstart"));
    });
    expect(panel?.className).toContain("pointer-events-none");
    act(() => vi.advanceTimersByTime(500));
    expect(panel?.className).not.toContain("pointer-events-none");
  });

  it("wakes from the Show links button and moves focus to the first action", async () => {
    renderPanel();
    await loadArt();
    const showLinks = screen.getByRole("button", { name: "Show links" });
    act(() => showLinks.focus());
    expect(state()).toBe("awake");
    expect(document.activeElement).toBe(
      screen.getByRole("link", { name: "Home" })
    );
  });
});

describe("Screensaver loader", () => {
  it("renders the frame at once and swaps in the panel with search", async () => {
    render(<Screensaver {...panelProps} />);
    expect(state()).toBe("awake");
    expect(screen.getByText("That address floated away.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
    expect(await screen.findByRole("button", { name: "Search" })).toBeTruthy();
  });

  it("remembers input from before the panel loaded", async () => {
    render(<Screensaver {...panelProps} />);
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    });
    await screen.findByRole("button", { name: "Search" });
    await loadArt();
    expect(state()).toBe("awake");
  });
});
