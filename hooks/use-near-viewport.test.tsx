import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetPageActivityForTests } from "@/lib/page-activity";
import {
  mockRect,
  stubIdleCallback,
  stubIntersectionObserver,
} from "@/lib/test-fixtures/dom";

import { useNearViewport } from "./use-near-viewport";

let io: ReturnType<typeof stubIntersectionObserver>;
let idle: ReturnType<typeof stubIdleCallback>;

function Probe() {
  const { isNearViewport, ref } = useNearViewport("800px 0px");
  return <div data-near={isNearViewport} ref={ref} />;
}

const enterMargin = () => act(() => io.triggerAll(true));
const scrollPage = () => act(() => window.dispatchEvent(new Event("scroll")));
const runIdle = () => act(() => idle.runAll());

function placeElement(top: number) {
  const element = document.querySelector("[data-near]");
  if (!element) {
    throw new Error("Probe not rendered");
  }
  mockRect(element, 0, top, 100, 100);
}

beforeEach(() => {
  io = stubIntersectionObserver();
  idle = stubIdleCallback();
});

afterEach(() => {
  cleanup();
  resetPageActivityForTests();
  vi.unstubAllGlobals();
});

describe("useNearViewport", () => {
  it("starts outside the near-viewport state", () => {
    render(<Probe />);
    expect(document.querySelector("[data-near='false']")).toBeTruthy();
    expect(io.observe).toHaveBeenCalledOnce();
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
    expect(io.disconnect).toHaveBeenCalledOnce();
  });

  it("activates immediately without IntersectionObserver", () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Probe />);
    expect(document.querySelector("[data-near='true']")).toBeTruthy();
  });

  it("disconnects when unmounted before intersection", () => {
    const view = render(<Probe />);
    view.unmount();
    expect(io.disconnect).toHaveBeenCalledOnce();
  });
});
