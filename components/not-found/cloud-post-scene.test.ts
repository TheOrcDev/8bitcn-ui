import { afterEach, describe, expect, it, vi } from "vitest";

import { mockRect, stubMatchMedia } from "@/lib/test-fixtures/dom";

import {
  celestial,
  compile,
  DAY_SECONDS,
  layoutFor,
  paletteAt,
  startCloudPost,
} from "./cloud-post-scene";

describe("layoutFor", () => {
  it.each([
    [1650, 962, 1],
    [1440, 900, 2],
    [360, 780, 3],
    [390, 844, 1.5],
  ])("covers %ix%i at dpr %d with whole device pixels", (width, height, dpr) => {
    const { cssScale, h, pixel, w } = layoutFor(width, height, dpr);
    expect(Number.isInteger(pixel)).toBe(true);
    expect(pixel).toBeGreaterThanOrEqual(2);
    expect(w * cssScale).toBeGreaterThanOrEqual(width);
    expect(h * cssScale).toBeGreaterThanOrEqual(height);
    // About 180 logical pixels across the short side.
    expect(Math.min(w, h / 1.2)).toBeGreaterThan(120);
    expect(Math.min(w, h / 1.2)).toBeLessThan(260);
  });
});

describe("tiny or collapsed windows", () => {
  it("still lays out at least 1 x 2 logical pixels", () => {
    for (const [width, height] of [
      [0, 0],
      [300, 1],
      [1, 300],
    ]) {
      const { h, w } = layoutFor(width, height, 1);
      expect(w).toBeGreaterThanOrEqual(1);
      expect(h).toBeGreaterThanOrEqual(2);
    }
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // A 2D context that throws like a browser does for an empty image.
  function fakeContext() {
    return {
      createImageData(width: number, height: number) {
        if (width < 1 || height < 1) {
          throw new DOMException("The source width is 0.", "IndexSizeError");
        }
        return {
          data: new Uint8ClampedArray(width * height * 4),
          height,
          width,
        };
      },
      fillRect: vi.fn(),
      fillStyle: "",
      putImageData: vi.fn(),
    };
  }

  it.each([
    [0, 0],
    [300, 1],
  ])("draws without throwing in a %ix%i parent, and on resize", (width, height) => {
    stubMatchMedia(false);
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      fakeContext() as unknown as CanvasRenderingContext2D
    );
    const parent = document.createElement("div");
    const canvas = document.createElement("canvas");
    parent.append(canvas);
    document.body.append(parent);
    mockRect(parent, 0, 0, width, height);

    const stop = startCloudPost(canvas);
    expect(() => {
      frames.shift()?.(16);
      frames.shift()?.(32);
      window.dispatchEvent(new Event("resize"));
    }).not.toThrow();
    stop();
    parent.remove();
  });
});

describe("the day", () => {
  it("repeats: phase 0 and 1 (and 1.25 and 0.25) look the same", () => {
    expect(paletteAt(1)).toEqual(paletteAt(0));
    expect(paletteAt(1.25)).toEqual(paletteAt(0.25));
  });

  it("goes from day to night and back", () => {
    expect(paletteAt(0.1).night).toBe(0);
    expect(paletteAt(0.6).night).toBe(1);
    expect(paletteAt(1.6).night).toBe(1);
  });

  it("brings the moon back every night, not just the first", () => {
    for (const day of [0, 1, 2, 7]) {
      expect(celestial(day + 0.6).moon).not.toBeNull();
      expect(celestial(day + 0.6).sun).toBeNull();
      expect(celestial(day + 0.1).sun).not.toBeNull();
      expect(celestial(day + 0.1).moon).toBeNull();
    }
    // The reviewer's frames: 24 s, 64 s and 104 s are all night.
    for (const seconds of [24, 64, 104]) {
      expect(celestial(seconds / DAY_SECONDS).moon).not.toBeNull();
    }
  });
});

describe("compile", () => {
  it("merges runs of one colour and skips empty pixels", () => {
    expect(compile(["aab.", ".bb"], { a: "red", b: "blue" })).toEqual([
      ["red", 0, 0, 2],
      ["blue", 2, 0, 1],
      ["blue", 1, 1, 2],
    ]);
  });
});
