// Axe Trail sound effects: short chiptune blips synthesized with WebAudio,
// so the game ships no audio files. Off until the player turns Sound on;
// the AudioContext is only created inside that click (browsers need one).

import type { GameEvent, GameEventType } from "@/lib/games/axe-trail/world";

type Wave = OscillatorType | "noise";

interface Tone {
  /** Seconds after the sound starts. */
  at?: number;
  dur: number;
  freq: number;
  gain?: number;
  /** Slides to this frequency by the end. */
  to?: number;
  wave: Wave;
}

const notes = (wave: Wave, freqs: readonly number[], dur: number): Tone[] =>
  freqs.map((freq, i) => ({ at: i * dur, dur, freq, wave }));

const SOUNDS: Partial<Record<GameEventType, readonly Tone[]>> = {
  bossdown: [
    { dur: 0.4, freq: 300, wave: "noise" },
    ...notes("square", [784, 659, 523, 392, 523, 784], 0.09),
  ],
  checkpoint: notes("square", [523, 659, 784], 0.07),
  crate: [{ dur: 0.08, freq: 900, gain: 0.7, wave: "noise" }],
  crumble: [{ dur: 0.12, freq: 300, gain: 0.5, wave: "noise" }],
  dash: [{ dur: 0.1, freq: 120, to: 420, wave: "sawtooth" }],
  gameover: notes("triangle", [392, 330, 262, 196], 0.16),
  hit: [{ dur: 0.07, freq: 240, to: 120, wave: "square" }],
  hurt: [{ dur: 0.25, freq: 220, to: 60, wave: "sawtooth" }],
  jump: [{ dur: 0.09, freq: 300, gain: 0.6, to: 620, wave: "square" }],
  kill: [
    { dur: 0.06, freq: 900, gain: 0.6, wave: "noise" },
    { at: 0.03, dur: 0.14, freq: 440, to: 110, wave: "square" },
  ],
  meat: [{ dur: 0.14, freq: 520, to: 780, wave: "triangle" }],
  respawn: [{ dur: 0.14, freq: 330, to: 660, wave: "triangle" }],
  roar: [{ dur: 0.55, freq: 110, gain: 0.9, to: 55, wave: "sawtooth" }],
  rock: [{ dur: 0.16, freq: 180, wave: "noise" }],
  rune: notes("triangle", [660, 880, 1100, 1320], 0.06),
  shard: notes("square", [988, 1319], 0.045),
  slam: [
    { dur: 0.3, freq: 160, wave: "noise" },
    { dur: 0.25, freq: 90, to: 40, wave: "square" },
  ],
  splash: [{ dur: 0.22, freq: 500, gain: 0.8, wave: "noise" }],
  swing: [{ dur: 0.06, freq: 1400, gain: 0.35, wave: "noise" }],
  wall: [{ dur: 0.18, freq: 220, wave: "noise" }],
  won: notes("square", [523, 659, 784, 1046], 0.1),
};

const MASTER_VOLUME = 0.12;

export interface Sfx {
  /** Releases the AudioContext, when the game goes away. */
  close(): void;
  /** Plays each kind of event once, however many happened this frame. */
  playEvents(events: readonly GameEvent[]): void;
  /** Turns sound on or off; call it from the click that turns it on. */
  setEnabled(on: boolean): void;
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function source(
  ctx: AudioContext,
  noise: AudioBuffer,
  tone: Tone,
  start: number
): AudioScheduledSourceNode {
  if (tone.wave === "noise") {
    const node = ctx.createBufferSource();
    node.buffer = noise;
    node.playbackRate.value = tone.freq / 600;
    return node;
  }
  const osc = ctx.createOscillator();
  osc.type = tone.wave;
  osc.frequency.setValueAtTime(tone.freq, start);
  if (tone.to) {
    osc.frequency.exponentialRampToValueAtTime(tone.to, start + tone.dur);
  }
  return osc;
}

function playTone(
  ctx: AudioContext,
  out: AudioNode,
  noise: AudioBuffer,
  tone: Tone
): void {
  const start = ctx.currentTime + (tone.at ?? 0);
  const env = ctx.createGain();
  env.gain.setValueAtTime(tone.gain ?? 1, start);
  env.gain.exponentialRampToValueAtTime(0.001, start + tone.dur);
  const node = source(ctx, noise, tone, start);
  node.connect(env).connect(out);
  node.start(start);
  node.stop(start + tone.dur + 0.02);
}

export function createSfx(): Sfx {
  let ctx: AudioContext | null = null;
  let out: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let enabled = false;

  const open = () => {
    if (ctx || typeof AudioContext === "undefined") {
      return;
    }
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = MASTER_VOLUME;
    out.connect(ctx.destination);
    noise = noiseBuffer(ctx);
  };

  return {
    close() {
      enabled = false;
      ctx?.close().catch(() => undefined);
      ctx = null;
      out = null;
      noise = null;
    },
    playEvents(events) {
      if (!(enabled && ctx && out && noise) || ctx.state !== "running") {
        return;
      }
      const played = new Set<GameEventType>();
      for (const { type } of events) {
        const tones = SOUNDS[type];
        if (tones && !played.has(type)) {
          played.add(type);
          for (const tone of tones) {
            playTone(ctx, out, noise, tone);
          }
        }
      }
    },
    setEnabled(on) {
      enabled = on;
      if (!on) {
        ctx?.suspend().catch(() => undefined);
        return;
      }
      open();
      ctx?.resume().catch(() => undefined);
    },
  };
}
