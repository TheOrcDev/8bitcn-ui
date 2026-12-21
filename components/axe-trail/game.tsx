"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  BossBar,
  Hud,
  type HudState,
  LevelProgress,
} from "@/components/axe-trail/hud";
import {
  type GameSettings,
  type LevelResult,
  type MenuActions,
  Menus,
  type Screen,
} from "@/components/axe-trail/menus";
import { type PadAction, TouchPads } from "@/components/axe-trail/touch-pads";
import { createSfx, type Sfx } from "@/lib/games/axe-trail/audio";
import { applyAction, KEY_ACTIONS } from "@/lib/games/axe-trail/controls";
import { ENEMY_SPECS, WARDEN_SLEEP } from "@/lib/games/axe-trail/enemies";
import {
  advanceGame,
  bossOf,
  createGame,
  levelProgress,
  retryFromCheckpoint,
} from "@/lib/games/axe-trail/engine";
import {
  applyPad,
  EMPTY_PAD,
  justPressed,
  type PadSnapshot,
  readPad,
} from "@/lib/games/axe-trail/gamepad";
import { hasDash, LEVELS } from "@/lib/games/axe-trail/levels";
import {
  type Art,
  biomePoster,
  createArt,
  renderGame,
} from "@/lib/games/axe-trail/render";
import {
  EMPTY_SAVE,
  loadSave,
  recordWin,
  type SaveData,
  writeSave,
} from "@/lib/games/axe-trail/save";
import {
  createInput,
  type GameEvent,
  type GameState,
  MAX_FRAME_DELTA,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "@/lib/games/axe-trail/world";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const EMPTY_HUD: HudState = {
  bossHp: null,
  bossMax: 1,
  hearts: 3,
  maxHearts: 3,
  progress: 0,
  runes: 0,
  runesTotal: 0,
  seconds: 0,
  shards: 0,
};

const HUD_EVERY_FRAMES = 6;
const SLOW_SPEED = 0.8;

const isFirstOfBiome = (index: number) =>
  index === 0 || LEVELS[index - 1]?.biome !== LEVELS[index]?.biome;

const levelIndexOf = (state: GameState) =>
  LEVELS.findIndex((l) => l.id === state.level.def.id);

const ANNOUNCEMENTS: Partial<
  Record<GameEvent["type"], (state: GameState) => string>
> = {
  bossdown: () => "The Rust Warden falls. Light the totem.",
  checkpoint: () => "Checkpoint reached.",
  gameover: () => "Game over.",
  hurt: (s) => `Ouch. ${s.hearts} ${s.hearts === 1 ? "heart" : "hearts"} left.`,
  meat: () => "Meat. One heart back.",
  roar: () => "The Rust Warden wakes.",
  rune: (s) => `Runestone found, ${s.runes} of ${s.runesTotal}.`,
  won: () => "The totem is lit. Level complete.",
};

/** The last thing worth saying out loud from this frame's events. */
function announcementFor(state: GameState): string | null {
  let text: string | null = null;
  for (const event of state.events) {
    text = ANNOUNCEMENTS[event.type]?.(state) ?? text;
  }
  return text;
}

function hudFrom(state: GameState): HudState {
  const boss = bossOf(state);
  const awake = boss?.alive === true && boss.phase !== WARDEN_SLEEP;
  return {
    bossHp: awake ? boss.hp : null,
    bossMax: boss ? ENEMY_SPECS[boss.kind].hp : 1,
    hearts: state.hearts,
    maxHearts: state.maxHearts,
    progress: Math.round(levelProgress(state) * 50) / 50,
    runes: state.runes,
    runesTotal: state.runesTotal,
    seconds: Math.floor(state.time),
    shards: state.shards,
  };
}

const sameHud = (a: HudState, b: HudState) =>
  (Object.keys(a) as (keyof HudState)[]).every((k) => a[k] === b[k]);

const FOCUSABLE = "button:not([disabled]), [role=switch]";

/** Moves menu focus with the d-pad and presses the focused item with A. */
function menuPadStep(
  overlay: HTMLElement | null,
  pad: PadSnapshot,
  before: PadSnapshot
): void {
  if (!overlay) {
    return;
  }
  const items = [...overlay.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const at = items.indexOf(document.activeElement as HTMLElement);
  if (justPressed(pad, before, "confirm") && at >= 0) {
    items[at].click();
    return;
  }
  const step =
    Number(justPressed(pad, before, "down")) -
    Number(justPressed(pad, before, "up"));
  if (step === 0 || items.length === 0) {
    return;
  }
  // From outside the menu, down goes to the first item and up to the last.
  const from = at < 0 && step < 0 ? 0 : at;
  const next = (from + step + items.length) % items.length;
  items[next].focus({ preventScroll: true });
}

/** Page controls that answer keys themselves (Space presses a button). */
const PAGE_CONTROL =
  "a[href], button, input, select, textarea, summary, [contenteditable], [role=button], [role=checkbox], [role=link], [role=menuitem], [role=option], [role=radio], [role=switch], [role=tab]";
/** Open popups: every key in them belongs to the popup. */
const PAGE_POPUP =
  "[role=dialog], [role=alertdialog], [role=menu], [role=listbox]";

/**
 * True when a key press belongs to the page, not the game: a shortcut with
 * Cmd, Ctrl or Alt (Ctrl+K opens the search), or a key on a focused control
 * or open popup outside the game, such as the HUD Pause button or a dialog.
 */
function isPageKey(event: KeyboardEvent, stage: HTMLElement | null): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) {
    return true;
  }
  const target = event.target;
  if (!(target instanceof Element) || stage?.contains(target)) {
    return false;
  }
  return target.closest(`${PAGE_CONTROL}, ${PAGE_POPUP}`) !== null;
}

/** Screens that belong to an open level: the HUD shows and keys are read. */
const IN_LEVEL: readonly Screen[] = ["playing", "paused", "pauseOptions"];

/** Whole device pixels per game pixel, so the art stays crisp. */
function canvasScale(width: number): number {
  const dpr = window.devicePixelRatio || 1;
  const devicePixels = Math.max(1, Math.floor((width * dpr) / VIEW_WIDTH));
  return devicePixels / dpr;
}

export default function AxeTrailGame() {
  const controlsId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<GameState | null>(null);
  const artCache = useRef(new Map<string, Art>());
  const inputRef = useRef(createInput());
  const padRef = useRef<PadSnapshot>(EMPTY_PAD);

  const [screen, setScreen] = useState<Screen>("title");
  const [levelIndex, setLevelIndex] = useState(0);
  const [hud, setHud] = useState<HudState>(EMPTY_HUD);
  const [save, setSave] = useState<SaveData>(EMPTY_SAVE);
  const [announcement, setAnnouncement] = useState("");
  const [poster, setPoster] = useState<string | undefined>();
  const [scale, setScale] = useState(1);
  const [touch, setTouch] = useState(false);
  const [gamepad, setGamepad] = useState(false);
  const [result, setResult] = useState<LevelResult | null>(null);
  const [settings, setSettings] = useState<GameSettings>({
    extraHearts: false,
    reduceMotion: false,
    safePits: false,
    slow: false,
    sound: false,
  });
  const settingsRef = useRef(settings);
  const sfxRef = useRef<Sfx | null>(null);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const level = LEVELS[levelIndex];

  // Saved progress, reduced motion and touch, read once on the client.
  useEffect(() => {
    setSave(loadSave(LEVELS.length));
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    setSettings((s) => ({ ...s, reduceMotion: motion.matches }));
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    const onTouch = () => setTouch(true);
    window.addEventListener("touchstart", onTouch, {
      once: true,
      passive: true,
    });
    // A pad plugged in before the page loaded reports no connect event.
    const onPads = () => setGamepad(readPad() !== null);
    onPads();
    window.addEventListener("gamepadconnected", onPads);
    window.addEventListener("gamepaddisconnected", onPads);
    return () => {
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("gamepadconnected", onPads);
      window.removeEventListener("gamepaddisconnected", onPads);
    };
  }, []);

  // Close the audio when the player leaves /play.
  useEffect(
    () => () => {
      sfxRef.current?.close();
      sfxRef.current = null;
    },
    []
  );

  // Fit the canvas to its column in whole device pixels.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) {
      return;
    }
    const update = () => setScale(canvasScale(frame.clientWidth));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const artFor = useCallback((index: number): Art => {
    const biome = LEVELS[index].biome;
    let art = artCache.current.get(biome);
    if (!art) {
      art = createArt(biome);
      artCache.current.set(biome, art);
    }
    return art;
  }, []);

  const syncHud = useCallback((state: GameState) => {
    const next = hudFrom(state);
    setHud((prev) => (sameHud(prev, next) ? prev : next));
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.dataset.playerX = String(Math.round(state.player.x));
      canvas.dataset.playerY = String(Math.round(state.player.y));
    }
  }, []);

  const releaseInput = useCallback(() => {
    Object.assign(inputRef.current, createInput());
  }, []);

  const focusStage = useCallback(() => {
    stageRef.current?.focus({ preventScroll: true });
  }, []);

  const play = useCallback(() => {
    // A direction still held on the pad counts again after a pause.
    padRef.current = { ...padRef.current, left: false, right: false };
    setScreen("playing");
    focusStage();
  }, [focusStage]);

  const pause = useCallback(() => {
    releaseInput();
    setScreen((s) => (s === "playing" ? "paused" : s));
  }, [releaseInput]);

  const startLevel = useCallback(
    (index: number) => {
      const current = settingsRef.current;
      const state = createGame(LEVELS[index], {
        maxHearts: current.extraHearts ? 5 : 3,
        safePits: current.safePits,
      });
      stateRef.current = state;
      setLevelIndex(index);
      releaseInput();
      syncHud(state);
      const ctx = canvasRef.current?.getContext("2d");
      if (ctx) {
        renderGame(ctx, state, artFor(index), {
          reduceMotion: current.reduceMotion,
        });
      }
      if (isFirstOfBiome(index)) {
        setPoster(biomePoster(artFor(index)));
        setScreen("intro");
      } else {
        play();
      }
    },
    [artFor, play, releaseInput, syncHud]
  );

  const finishLevel = useCallback((state: GameState) => {
    if (state.status === "gameover") {
      setScreen("gameover");
      return;
    }
    const record = { runes: state.runes, time: state.time };
    setResult({
      runes: state.runes,
      runesTotal: state.runesTotal,
      shards: state.shards,
      time: state.time,
    });
    setSave((prev) => {
      const next = recordWin(
        prev,
        levelIndexOf(state),
        state.level.def.id,
        record,
        LEVELS.length
      );
      writeSave(next);
      return next;
    });
    setScreen("won");
  }, []);

  // The loop: fixed steps from requestAnimationFrame, only while playing.
  useEffect(() => {
    const state = stateRef.current;
    const ctx = canvasRef.current?.getContext("2d");
    if (screen !== "playing" || !state || !ctx) {
      return;
    }
    const art = artFor(levelIndexOf(state));
    const input = inputRef.current;
    let last = performance.now();
    let banked = 0;
    let lastHudFrame = state.frame;
    let frameId = 0;

    const tick = (now: number) => {
      const delta = Math.max(0, Math.min((now - last) / 1000, MAX_FRAME_DELTA));
      last = now;
      const pad = readPad() ?? EMPTY_PAD;
      applyPad(input, pad, padRef.current);
      const pausePressed = justPressed(pad, padRef.current, "pause");
      padRef.current = pad;
      if (pausePressed) {
        pause();
        return;
      }
      const speed = settingsRef.current.slow ? SLOW_SPEED : 1;
      banked = advanceGame(state, input, banked + delta * speed);
      const said = announcementFor(state);
      if (said) {
        setAnnouncement(said);
      }
      sfxRef.current?.playEvents(state.events);
      const eventful = state.events.length > 0;
      state.events.length = 0;
      renderGame(ctx, state, art, {
        reduceMotion: settingsRef.current.reduceMotion,
      });
      if (eventful || state.frame - lastHudFrame >= HUD_EVERY_FRAMES) {
        lastHudFrame = state.frame;
        syncHud(state);
      }
      if (state.status === "playing") {
        frameId = requestAnimationFrame(tick);
      } else {
        finishLevel(state);
      }
    };
    frameId = requestAnimationFrame(tick);

    const onHidden = () => {
      if (document.hidden) {
        pause();
      }
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onHidden);
    };
  }, [artFor, finishLevel, pause, screen, syncHud]);

  // With a pad connected, menus read it too: the d-pad moves focus, A
  // presses the focused button and Start resumes.
  useEffect(() => {
    if (!gamepad || screen === "playing") {
      return;
    }
    let frameId = 0;
    const poll = () => {
      const pad = readPad() ?? EMPTY_PAD;
      const before = padRef.current;
      padRef.current = pad;
      if (justPressed(pad, before, "pause") && screen === "paused") {
        play();
        return;
      }
      menuPadStep(overlayRef.current, pad, before);
      frameId = requestAnimationFrame(poll);
    };
    frameId = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(frameId);
  }, [gamepad, play, screen]);

  // Menus take focus when they open, so the keyboard can drive them.
  useEffect(() => {
    if (screen === "playing") {
      return;
    }
    overlayRef.current
      ?.querySelector<HTMLElement>(FOCUSABLE)
      ?.focus({ preventScroll: true });
  }, [screen]);

  // Keys are read at the window while a level is open, so clicking the page
  // around the game never locks the orc out (and Escape still pauses).
  useEffect(() => {
    if (!IN_LEVEL.includes(screen)) {
      return;
    }
    const togglePause = () => {
      if (screen === "playing") {
        pause();
      } else if (screen === "paused") {
        play();
      } else {
        setScreen("paused");
      }
    };
    // A release always lets go, so a key held into a shortcut or the search
    // box can't stick; it has no default to block.
    const onKeyUp = (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (action && action !== "pause") {
        applyAction(inputRef.current, action, false, false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (!action || isPageKey(event, stageRef.current)) {
        return;
      }
      if (action === "pause") {
        if (!event.repeat) {
          event.preventDefault();
          togglePause();
        }
        return;
      }
      if (screen !== "playing") {
        return;
      }
      event.preventDefault();
      applyAction(inputRef.current, action, true, !event.repeat);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [pause, play, screen]);

  const onPad = useCallback((action: PadAction, down: boolean) => {
    applyAction(inputRef.current, action, down, true);
  }, []);

  const actions: MenuActions = useMemo(
    () => ({
      goTo: setScreen,
      play,
      retry: () => {
        const state = stateRef.current;
        if (state) {
          retryFromCheckpoint(state);
          syncHud(state);
          play();
        }
      },
      setSettings: (update) => {
        // Runs inside the switch's click, so the browser lets audio start.
        const next = update(settingsRef.current);
        sfxRef.current ??= createSfx();
        sfxRef.current.setEnabled(next.sound);
        settingsRef.current = next;
        setSettings(next);
      },
      startLevel,
    }),
    [play, startLevel, syncHud]
  );

  const canvasWidth = VIEW_WIDTH * scale;
  const canvasHeight = VIEW_HEIGHT * scale;
  const overlay = screen !== "playing";
  const inLevel = IN_LEVEL.includes(screen);

  return (
    <div
      className="flex flex-col gap-3"
      data-game="axe-trail"
      data-level={level.id}
      data-screen={screen}
    >
      <div className={cn("min-h-10", !inLevel && "invisible")}>
        <Hud
          hud={hud}
          levelLabel={`${level.id} ${level.name}`}
          onPause={pause}
        />
      </div>

      <div className="w-full" ref={frameRef}>
        <div
          aria-describedby={controlsId}
          aria-label="Axe Trail game"
          aria-roledescription="game"
          className={cn(
            "relative mx-auto overflow-hidden border-4 border-foreground bg-[#1a1a2e] outline-none focus-visible:ring-4 focus-visible:ring-ring dark:border-ring",
            overlay && "min-h-[26rem]"
          )}
          ref={stageRef}
          role="application"
          style={{ width: canvasWidth + 8 }}
          // biome-ignore lint/a11y/noNoninteractiveTabindex: the game region must take focus to read the keyboard
          tabIndex={0}
        >
          <canvas
            className="block [image-rendering:pixelated]"
            data-scene="axe-trail"
            height={VIEW_HEIGHT}
            ref={canvasRef}
            style={{ height: canvasHeight, width: canvasWidth }}
            width={VIEW_WIDTH}
          />
          {overlay ? (
            <div
              className="absolute inset-0 flex items-start justify-center overflow-y-auto bg-black/50 p-3 sm:items-center"
              ref={overlayRef}
            >
              <div className="w-full max-w-lg">
                <Menus
                  actions={actions}
                  level={level}
                  levelIndex={levelIndex}
                  poster={poster}
                  result={result}
                  save={save}
                  screen={screen}
                  settings={settings}
                />
              </div>
            </div>
          ) : null}
        </div>
        {touch && inLevel ? (
          <div className="mx-auto" style={{ maxWidth: canvasWidth + 8 }}>
            <TouchPads dash={hasDash(level.biome)} onPress={onPad} />
          </div>
        ) : null}
      </div>

      <div className={cn(!inLevel && "invisible")}>
        {hud.bossHp === null ? (
          <LevelProgress value={hud.progress} />
        ) : (
          <BossBar hp={hud.bossHp} max={hud.bossMax} />
        )}
      </div>
      <p className="sr-only" id={controlsId}>
        Arrow keys or A and D move, Space jumps, X swings the axe, C or Shift
        chop-dashes from the bog on, Escape pauses. A gamepad works too.
      </p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
