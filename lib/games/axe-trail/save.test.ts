import { afterEach, describe, expect, it, vi } from "vitest";

import {
  EMPTY_SAVE,
  formatTime,
  loadSave,
  recordWin,
} from "@/lib/games/axe-trail/save";

const LEVEL_COUNT = 7;

/** A window whose localStorage holds `raw` under the save key. */
function storeRaw(raw: string | null) {
  vi.stubGlobal("window", {
    localStorage: { getItem: () => raw, setItem: () => undefined },
  });
}

describe("Axe Trail save", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("starts fresh with nothing saved", () => {
    storeRaw(null);
    expect(loadSave(LEVEL_COUNT)).toEqual(EMPTY_SAVE);
  });

  it("clamps an out-of-range unlocked level", () => {
    storeRaw(JSON.stringify({ best: {}, unlocked: 99 }));
    expect(loadSave(LEVEL_COUNT).unlocked).toBe(LEVEL_COUNT - 1);
    storeRaw(JSON.stringify({ best: {}, unlocked: -3 }));
    expect(loadSave(LEVEL_COUNT).unlocked).toBe(0);
    storeRaw(JSON.stringify({ best: {}, unlocked: 2.5 }));
    expect(loadSave(LEVEL_COUNT).unlocked).toBe(0);
  });

  it("drops malformed best times and survives broken JSON", () => {
    storeRaw(
      JSON.stringify({
        best: { "1-1": { runes: 2, time: 40 }, "1-2": { runes: "lots" } },
        unlocked: 1,
      })
    );
    expect(loadSave(LEVEL_COUNT).best).toEqual({
      "1-1": { runes: 2, time: 40 },
    });
    storeRaw("{not json");
    expect(loadSave(LEVEL_COUNT)).toEqual(EMPTY_SAVE);
  });

  it("keeps the best time and most runes, and unlocks the next level", () => {
    const first = recordWin(EMPTY_SAVE, 0, "1-1", { runes: 1, time: 50 }, 7);
    const second = recordWin(first, 0, "1-1", { runes: 3, time: 60 }, 7);
    expect(second.best["1-1"]).toEqual({ runes: 3, time: 50 });
    expect(second.unlocked).toBe(1);
    const last = recordWin(second, 6, "4-1", { runes: 0, time: 9 }, 7);
    expect(last.unlocked).toBe(6);
  });

  it("formats times as minutes and seconds", () => {
    expect(formatTime(65.9)).toBe("1:05");
    expect(formatTime(-1)).toBe("0:00");
  });
});
