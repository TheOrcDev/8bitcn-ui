import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetPageActivityForTests } from "@/lib/page-activity";

import { useNearViewport } from "./use-near-viewport";

let callback: IntersectionObserverCallback | undefined;
const disconnectMock = vi.fn();
const observeMock = vi.fn();
let idleCallbacks: IdleRequestCallback[] = [];

function Probe() {
  const { isNearViewport, ref } = useNearViewport("800px 0px");
  return <div data-near={isNearViewport} ref={ref} />;
}

function enterMargin() {
  act(() =>
    callback?.(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver
    )
  );
}

function scrollPage() {
  act(() => {
    window.dispatchEvent(new Event("scroll"));
  });
}

function runIdle() {
  act(() => {
    for (const idle of idleCallbacks.splice(0)) {
      idle({ didTimeout: false, timeRemaining: () => 50 });
    }
  });
}

function placeElement(top: number) {
  const element = document.querySelector("[data-near]");
  if (!element) {
    throw new Error("Probe not rendered");
  }
  element.getBoundingClientRect = () =>
    ({ top, bottom: top + 100, left: 0, right: 100 }) as DOMRect;
}

beforeEach(() => {
  class Observer {
    constructor(nextCallback: IntersectionObserverCallback) {
      callback = nextCallback;
    }
    disconnect = disconnectMock;
    observe = observeMock;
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
  cleanup();
  disconnectMock.mockReset();
  observeMock.mockReset();
  callback = undefined;
  idleCallbacks = [];
  resetPageActivityForTests();
  vi.unstubAllGlobals();
});

describe("useNearViewport", () => {
  it("starts outside the near-viewport state", () => {
    render(<Probe />);
    expect(document.querySelector("[data-near='false']")).toBeTruthy();
    expect(observeMock).toHaveBeenCalledOnce();
  });

  it("ignores the margin until the visitor scrolls", () => {
    render(<Probe />);
    placeElement(1200);
    enterMargin();
    expect(document.querySelector("[data-near='false']")).toBeTruthy();
    scrollPage();
    expect(document.querySelector("[data-near='true']")).toBeTruthy();
  });

  it("activates an on-screen element once the page is idle", () => {
    render(<Probe />);
    placeElement(400);
    expect(document.querySelector("[data-near='false']")).toBeTruthy();
    runIdle();
    expect(document.querySelector("[data-near='true']")).toBeTruthy();
  });

  it("stays idle for an element below the fold", () => {
    render(<Probe />);
    placeElement(1200);
    enterMargin();
    runIdle();
    expect(document.querySelector("[data-near='false']")).toBeTruthy();
  });

  it("disconnects only once after activation", () => {
    render(<Probe />);
    enterMargin();
    scrollPage();
    expect(disconnectMock).toHaveBeenCalledOnce();
  });

  it("activates immediately without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Probe />);
    expect(document.querySelector("[data-near='true']")).toBeTruthy();
  });

  it("disconnects when unmounted before intersection", () => {
    const view = render(<Probe />);
    view.unmount();
    expect(disconnectMock).toHaveBeenCalledOnce();
  });
});
