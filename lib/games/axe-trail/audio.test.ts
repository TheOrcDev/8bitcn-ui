import { afterEach, describe, expect, it, vi } from "vitest";

import { createSfx } from "@/lib/games/axe-trail/audio";

// A stand-in AudioContext that records what the game asks it to play.
class FakeContext {
  static started: string[] = [];
  currentTime = 0;
  destination = {};
  sampleRate = 8000;
  state = "suspended";

  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  createBufferSource() {
    return this.node("noise");
  }
  createGain() {
    return this.node("gain");
  }
  createOscillator() {
    return this.node("osc");
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
  private node(kind: string) {
    const param = {
      exponentialRampToValueAtTime: () => undefined,
      setValueAtTime: () => undefined,
      value: 1,
    };
    const node = {
      buffer: null,
      connect: () => node,
      frequency: param,
      gain: param,
      playbackRate: param,
      start: () => FakeContext.started.push(kind),
      stop: () => undefined,
      type: "",
    };
    return node;
  }
}

describe("Axe Trail sound", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    FakeContext.started = [];
  });

  it("stays silent and never opens audio until turned on", () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const sfx = createSfx();
    sfx.playEvents([{ type: "jump", x: 0, y: 0 }]);
    expect(FakeContext.started).toEqual([]);
  });

  it("plays each kind of event once per frame when on", async () => {
    vi.stubGlobal("AudioContext", FakeContext);
    const sfx = createSfx();
    sfx.setEnabled(true);
    await Promise.resolve();
    sfx.playEvents([
      { type: "shard", x: 0, y: 0 },
      { type: "shard", x: 0, y: 0 },
      { type: "land", x: 0, y: 0 },
    ]);
    // Two notes for one shard pickup; "land" has no sound.
    expect(FakeContext.started).toEqual(["osc", "osc"]);
  });

  it("does nothing where the browser has no WebAudio", () => {
    const sfx = createSfx();
    expect(() => {
      sfx.setEnabled(true);
      sfx.playEvents([{ type: "won", x: 0, y: 0 }]);
    }).not.toThrow();
  });
});
