import { createChange, definePrimitive } from "@ui-sdk/core";

import {
  advanceBrickBreaker,
  BRICK_BREAKER_BOARD_HEIGHT,
  BRICK_BREAKER_BOARD_WIDTH,
  BRICK_BREAKER_FIXED_STEP,
  BRICK_BREAKER_MAX_FRAME_DELTA,
  type BrickBreakerEvent,
  type BrickBreakerInput,
  type BrickBreakerPhase,
  type BrickBreakerState,
  createBrickBreakerState,
  launchBrickBreakerBall,
  pauseBrickBreaker,
  resumeBrickBreaker,
  startBrickBreaker,
} from "@/lib/games/brick-breaker";

/** Where the game is: `idle`, `ready` (ball docked), `playing`, `paused`, `won` or `lost`. */
export type BrickBreakerStatus = BrickBreakerPhase;

export const BRICK_BREAKER_DEFAULT_SEED = 404;
/** How far `moveLeft` and `moveRight` nudge the paddle, in board pixels. */
export const BRICK_BREAKER_NUDGE = 48;
/** The most physics frames one `step` call advances (100 seconds of play). */
export const BRICK_BREAKER_MAX_STEP_FRAMES = 12_000;

const MAX_PHYSICS_STEPS_PER_FRAME = 6;
const MAX_DEVICE_PIXEL_RATIO = 2;
const LAUNCH_SPEED = 200;
const LAUNCH_MIN_HORIZONTAL = 50;
const LAUNCH_HORIZONTAL_RANGE = 70;
const NON_REPEAT_KEYS = new Set([" ", "p", "escape", "r"]);
const MOVEMENT_KEYS: Readonly<Partial<Record<string, "left" | "right">>> = {
  a: "left",
  arrowleft: "left",
  arrowright: "right",
  d: "right",
};

function capturePointer(el: HTMLElement, pointerId: number) {
  try {
    el.setPointerCapture?.(pointerId);
  } catch {
    // jsdom 31+ and unconnected nodes throw if the pointer isn't active.
  }
}

function releaseCapturedPointer(el: HTMLElement, pointerId: number) {
  try {
    if (el.hasPointerCapture?.(pointerId)) {
      el.releasePointerCapture(pointerId);
    }
  } catch {
    // Capture can already have been lost.
  }
}

export const BRICK_BREAKER_STATUS_LABELS: Record<BrickBreakerStatus, string> =
  {
    idle: "WAITING",
    lost: "NO SIGNAL",
    paused: "PAUSED",
    playing: "PLAYING",
    ready: "READY",
    won: "ROUTE RESTORED",
  };

export const BRICK_BREAKER_ACTION_LABELS: Record<BrickBreakerStatus, string> =
  {
    idle: "START GAME",
    lost: "PLAY AGAIN",
    paused: "RESUME",
    playing: "PAUSE",
    ready: "LAUNCH",
    won: "PLAY AGAIN",
  };

export interface BrickBreakerOptions {
  /** Called before an action changes the status. `details.cancel()` refuses it. */
  onStatusChange?: (
    status: BrickBreakerStatus,
    details: { cancel: () => void; reason: string; source: string }
  ) => void;
  /** Seeds the launch angles, so the same seed and inputs replay the same game. */
  seed?: number;
  /** Never runs the animation loop: the game only advances through `step`. For CI. */
  stepMode?: boolean;
}

export interface BrickBreakerPrimitiveState {
  announcement: string;
  lives: number;
  /** The paddle's left edge, in board pixels (0–408). */
  paddle: number;
  score: number;
  status: BrickBreakerStatus;
}

/** What the block's HUD reads from the root part. */
export type BrickBreakerHud = Omit<BrickBreakerPrimitiveState, "paddle">;

interface CanvasColors {
  accent: string;
  background: string;
  border: string;
  foreground: string;
  muted: string;
  primary: string;
  secondary: string;
}

const FALLBACK_COLORS: CanvasColors = {
  accent: "Highlight",
  background: "Canvas",
  border: "GrayText",
  foreground: "CanvasText",
  muted: "GrayText",
  primary: "CanvasText",
  secondary: "GrayText",
};

/** Mulberry32: a small, fast seeded generator in [0, 1). */
export function createSeededRandom(seed: number): () => number {
  let value = Math.trunc(seed) >>> 0;
  return () => {
    value = (value + 0x6d_2b_79_f5) >>> 0;
    let mixed = value;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}

function aimLaunch(engine: BrickBreakerState, random: () => number): void {
  const direction = random() < 0.5 ? -1 : 1;
  const horizontal =
    direction * (LAUNCH_MIN_HORIZONTAL + random() * LAUNCH_HORIZONTAL_RANGE);
  engine.ball.vx = horizontal;
  engine.ball.vy = -Math.sqrt(LAUNCH_SPEED ** 2 - horizontal ** 2);
}

function getAnnouncement(
  events: BrickBreakerEvent[],
  engine: BrickBreakerState
): string | undefined {
  if (events.some((event) => event.type === "won")) {
    return "Route restored. Final score 404.";
  }
  if (events.some((event) => event.type === "lost")) {
    return "Game over. No signal.";
  }

  const lifeEvent = events.find(
    (event): event is Extract<BrickBreakerEvent, { type: "life-lost" }> =>
      event.type === "life-lost"
  );
  if (lifeEvent) {
    return `Ball lost. ${lifeEvent.livesRemaining} ${
      lifeEvent.livesRemaining === 1 ? "life" : "lives"
    } remaining.`;
  }

  if (engine.phase === "won") {
    return "Route restored. Final score 404.";
  }
  return;
}

function isPrimaryActionKey(key: string, status: BrickBreakerStatus): boolean {
  switch (key) {
    case " ":
      return status === "idle" || status === "ready";
    case "p":
    case "escape":
      return status === "playing" || status === "paused";
    case "r":
      return status === "won" || status === "lost";
    default:
      return false;
  }
}

function readCanvasColors(source: Element): CanvasColors {
  const styles = getComputedStyle(source);
  const read = (token: string, fallback: string) =>
    styles.getPropertyValue(token).trim() || fallback;
  return {
    accent: read("--accent", FALLBACK_COLORS.accent),
    background: read("--background", FALLBACK_COLORS.background),
    border: read("--border", FALLBACK_COLORS.border),
    foreground: read("--foreground", FALLBACK_COLORS.foreground),
    muted: read("--muted", FALLBACK_COLORS.muted),
    primary: read("--primary", FALLBACK_COLORS.primary),
    secondary: read("--secondary", FALLBACK_COLORS.secondary),
  };
}

function configureCanvas(canvas: HTMLCanvasElement): void {
  const pixelRatio = Math.min(
    window.devicePixelRatio || 1,
    MAX_DEVICE_PIXEL_RATIO
  );
  canvas.width = BRICK_BREAKER_BOARD_WIDTH * pixelRatio;
  canvas.height = BRICK_BREAKER_BOARD_HEIGHT * pixelRatio;

  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.imageSmoothingEnabled = false;
}

function drawBrickBreaker(
  canvas: HTMLCanvasElement,
  engine: BrickBreakerState,
  colors: CanvasColors
): void {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.clearRect(0, 0, BRICK_BREAKER_BOARD_WIDTH, BRICK_BREAKER_BOARD_HEIGHT);
  context.fillStyle = colors.background;
  context.fillRect(0, 0, BRICK_BREAKER_BOARD_WIDTH, BRICK_BREAKER_BOARD_HEIGHT);

  context.lineWidth = 4;
  context.strokeStyle = colors.border;
  context.strokeRect(2, 2, BRICK_BREAKER_BOARD_WIDTH - 4, 316);

  for (const brick of engine.bricks) {
    if (!brick.active) {
      continue;
    }

    const row = Math.round((brick.y - 38) / 18);
    context.fillStyle = row % 2 === 0 ? colors.primary : colors.secondary;
    context.fillRect(brick.x, brick.y, brick.width, brick.height);
    context.lineWidth = 2;
    context.strokeStyle = colors.foreground;
    context.strokeRect(
      brick.x + 1,
      brick.y + 1,
      brick.width - 2,
      brick.height - 2
    );
    context.fillStyle = colors.background;
    context.fillRect(brick.x + 5, brick.y + 4, brick.width - 10, 2);
  }

  context.fillStyle = colors.primary;
  context.fillRect(
    Math.round(engine.paddle.x),
    engine.paddle.y,
    engine.paddle.width,
    engine.paddle.height
  );
  context.fillStyle = colors.accent;
  context.fillRect(
    Math.round(engine.paddle.x) + 6,
    engine.paddle.y + 2,
    engine.paddle.width - 12,
    2
  );

  context.beginPath();
  context.fillStyle = colors.foreground;
  context.arc(engine.ball.x, engine.ball.y, engine.ball.radius, 0, Math.PI * 2);
  context.fill();

  if (engine.phase === "paused") {
    context.fillStyle = colors.muted;
    context.fillRect(218, 142, 16, 36);
    context.fillRect(246, 142, 16, 36);
  }
}

function initialState(): BrickBreakerPrimitiveState {
  const engine = createBrickBreakerState();
  return {
    announcement: "Brick Breaker is ready to start.",
    lives: engine.lives,
    paddle: Math.round(engine.paddle.x),
    score: engine.score,
    status: engine.phase,
  };
}

/**
 * The 404 brick breaker as a primitive: a canvas game on a fixed 1/120 s
 * physics step, driven by `requestAnimationFrame`, the keyboard, the pointer
 * or an agent. `seed` fixes the launch angles and `step` advances exact
 * frames, so a run replays the same way in CI.
 */
export const brickBreaker = definePrimitive({
  name: "brick-breaker",
  options: {
    onStatusChange: "callback",
    seed: "number",
    stepMode: "boolean",
  },
  controlled: ["status", "score", "lives", "paddle"],
  live: ["paddle"],
  state: (_options: BrickBreakerOptions): BrickBreakerPrimitiveState =>
    initialState(),
  api: (context) => {
    const change = createChange(context);
    const seedOf = () => context.options().seed ?? BRICK_BREAKER_DEFAULT_SEED;
    let engine = createBrickBreakerState();
    let random = createSeededRandom(seedOf());
    const input: BrickBreakerInput = { left: false, pointerX: null, right: false };
    const painters = new Set<() => void>();
    let alive = true;
    let frameId: number | null = null;
    let previousTimestamp: number | null = null;
    let accumulator = 0;
    let activePointer: number | null = null;
    let boards = 0;

    const paint = () => {
      for (const painter of painters) {
        painter();
      }
    };

    const publish = (announcement?: string) => {
      if (!alive) {
        return;
      }
      const current = context.store.get();
      const next: Partial<BrickBreakerPrimitiveState> = {};
      if (current.score !== engine.score) {
        next.score = engine.score;
      }
      if (current.lives !== engine.lives) {
        next.lives = engine.lives;
      }
      if (current.status !== engine.phase) {
        next.status = engine.phase;
      }
      const paddle = Math.round(engine.paddle.x);
      if (current.paddle !== paddle) {
        next.paddle = paddle;
      }
      if (announcement) {
        next.announcement = announcement;
      }
      if (Object.keys(next).length > 0) {
        context.store.set(next);
      }
    };

    const clearHeldInput = () => {
      input.left = false;
      input.right = false;
      input.pointerX = null;
    };

    const cancelLoop = () => {
      if (frameId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(frameId);
      }
      frameId = null;
      previousTimestamp = null;
      accumulator = 0;
    };

    const onFrame = (timestamp: number) => {
      frameId = null;
      if (!alive || engine.phase !== "playing") {
        return;
      }

      if (previousTimestamp === null) {
        previousTimestamp = timestamp;
        paint();
        scheduleFrame();
        return;
      }

      const elapsed = clamp(
        (timestamp - previousTimestamp) / 1000,
        0,
        BRICK_BREAKER_MAX_FRAME_DELTA
      );
      previousTimestamp = timestamp;
      const events: BrickBreakerEvent[] = [];
      let remaining = accumulator + elapsed;
      let steps = 0;

      while (
        remaining >= BRICK_BREAKER_FIXED_STEP &&
        steps < MAX_PHYSICS_STEPS_PER_FRAME &&
        engine.phase === "playing"
      ) {
        events.push(
          ...advanceBrickBreaker(engine, input, BRICK_BREAKER_FIXED_STEP)
        );
        remaining -= BRICK_BREAKER_FIXED_STEP;
        steps += 1;
      }
      if (
        steps === MAX_PHYSICS_STEPS_PER_FRAME &&
        remaining >= BRICK_BREAKER_FIXED_STEP
      ) {
        remaining = 0;
      }
      accumulator = remaining;

      paint();
      publish(events.length > 0 ? getAnnouncement(events, engine) : undefined);

      if (engine.phase !== "playing") {
        previousTimestamp = null;
        accumulator = 0;
        return;
      }
      scheduleFrame();
    };

    function scheduleFrame() {
      if (
        frameId !== null ||
        engine.phase !== "playing" ||
        !alive ||
        boards === 0 ||
        context.options().stepMode ||
        typeof requestAnimationFrame !== "function"
      ) {
        return;
      }
      frameId = requestAnimationFrame(onFrame);
    }

    /** Asks `onStatusChange` first; returns whether the app let it through. */
    const request = (
      status: BrickBreakerStatus,
      reason: string,
      event?: Event
    ) => change("status", status, { event, reason });

    const launch = () => {
      launchBrickBreakerBall(engine);
      aimLaunch(engine, random);
      previousTimestamp = null;
      accumulator = 0;
    };

    const focusPlayfield = () => {
      const playfield = context.element("playfield");
      if (playfield instanceof HTMLElement) {
        playfield.focus();
      }
    };

    const startGame = (event?: Event) => {
      if (engine.phase !== "idle" || !request("ready", "press", event)) {
        return;
      }
      startBrickBreaker(engine);
      publish("Game ready. Launch the ball.");
      paint();
      focusPlayfield();
    };

    const launchGame = (event?: Event) => {
      if (engine.phase !== "ready" || !request("playing", "press", event)) {
        return;
      }
      launch();
      publish("Ball launched.");
      paint();
      scheduleFrame();
      focusPlayfield();
    };

    const pauseGame = (
      event?: Event,
      announcement = "Game paused.",
      reason = "press"
    ) => {
      if (engine.phase !== "playing" || !request("paused", reason, event)) {
        return false;
      }
      pauseBrickBreaker(engine);
      clearHeldInput();
      cancelLoop();
      publish(announcement);
      paint();
      return true;
    };

    const resumeGame = (event?: Event) => {
      if (engine.phase !== "paused" || !request("playing", "press", event)) {
        return;
      }
      resumeBrickBreaker(engine);
      previousTimestamp = null;
      accumulator = 0;
      publish("Game resumed.");
      paint();
      scheduleFrame();
      focusPlayfield();
    };

    const freshEngine = () => {
      cancelLoop();
      clearHeldInput();
      engine = createBrickBreakerState();
      random = createSeededRandom(seedOf());
    };

    const restartGame = (event?: Event) => {
      if (!request("ready", "press", event)) {
        return;
      }
      freshEngine();
      startBrickBreaker(engine);
      publish("New game ready. Launch the ball.");
      paint();
      focusPlayfield();
    };

    const primary = (event?: Event) => {
      switch (engine.phase) {
        case "idle":
          startGame(event);
          break;
        case "ready":
          launchGame(event);
          break;
        case "playing":
          pauseGame(event);
          break;
        case "paused":
          resumeGame(event);
          break;
        default:
          restartGame(event);
      }
    };

    const nudge = (direction: -1 | 1, distance: unknown) => {
      const amount = distance === undefined ? BRICK_BREAKER_NUDGE : distance;
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        throw new Error(
          `Move the paddle by a positive number of pixels, not ${String(distance)}.`
        );
      }
      if (engine.phase !== "ready" && engine.phase !== "playing") {
        throw new Error(
          `The paddle can't move while the game is ${engine.phase}. Start the game first.`
        );
      }
      const target = clamp(
        engine.paddle.x + direction * amount,
        0,
        BRICK_BREAKER_BOARD_WIDTH - engine.paddle.width
      );
      if (
        !change("paddle", Math.round(target), {
          reason: direction < 0 ? "move-left" : "move-right",
        })
      ) {
        return;
      }
      input.pointerX = null;
      engine.paddle.x = target;
      engine.paddle.velocityX = 0;
      if (engine.ball.docked) {
        engine.ball.x = engine.paddle.x + engine.paddle.width / 2;
      }
      paint();
    };

    const updatePointer = (event: PointerEvent, el: Element) => {
      const bounds = el.getBoundingClientRect();
      const renderedX =
        bounds.width > 0
          ? ((event.clientX - bounds.left) / bounds.width) *
            BRICK_BREAKER_BOARD_WIDTH
          : BRICK_BREAKER_BOARD_WIDTH / 2;
      input.pointerX = clamp(renderedX, 0, BRICK_BREAKER_BOARD_WIDTH);

      if (engine.phase === "ready") {
        advanceBrickBreaker(engine, input, BRICK_BREAKER_FIXED_STEP);
        paint();
      }
    };

    const clearPointer = (pointerId: number) => {
      if (activePointer !== pointerId) {
        return;
      }
      activePointer = null;
      input.pointerX = null;
    };

    context.onDestroy(() => {
      alive = false;
      cancelLoop();
      clearHeldInput();
      painters.clear();
    });

    return {
      /** Starts the game and launches the ball, or resumes a paused game. */
      start: (event?: Event) => {
        switch (engine.phase) {
          case "idle":
            if (!request("playing", "start", event)) {
              return;
            }
            startBrickBreaker(engine);
            launch();
            publish("Ball launched.");
            paint();
            scheduleFrame();
            return;
          case "ready":
            launchGame(event);
            return;
          case "paused":
            resumeGame(event);
            return;
          case "playing":
            return;
          default:
            throw new Error(
              `The game is over (${engine.phase}). Reset it to play again.`
            );
        }
      },
      /** Pauses a running game. */
      pause: (event?: Event) => {
        if (engine.phase !== "playing") {
          throw new Error(
            `Nothing to pause: the game is ${engine.phase}, not playing.`
          );
        }
        pauseGame(event);
      },
      /** Nudges the paddle left, 48 board pixels by default. */
      moveLeft: (distance?: number) => nudge(-1, distance),
      /** Nudges the paddle right, 48 board pixels by default. */
      moveRight: (distance?: number) => nudge(1, distance),
      /** A new game: full wall, score 0, three lives, the seed's first launch. */
      reset: (event?: Event) => {
        if (!request("idle", "reset", event)) {
          return;
        }
        freshEngine();
        context.store.set({
          announcement: "Brick Breaker is ready to start.",
          lives: engine.lives,
          paddle: Math.round(engine.paddle.x),
          score: engine.score,
        });
        paint();
      },
      /**
       * Frame advance: runs exactly `frames` physics steps (1/120 s each) with
       * the paddle still, launching first when the ball is docked. Real-time
       * play holds, so the game is `paused` afterwards unless the run ended or
       * `stepMode` is on. Deterministic for a given seed.
       */
      step: (frames: number = 1) => {
        if (
          !Number.isInteger(frames) ||
          frames < 1 ||
          frames > BRICK_BREAKER_MAX_STEP_FRAMES
        ) {
          throw new Error(
            `Step takes a whole number of frames from 1 to ${BRICK_BREAKER_MAX_STEP_FRAMES}, not ${String(frames)}.`
          );
        }
        if (engine.phase === "won" || engine.phase === "lost") {
          throw new Error(
            `The game is over (${engine.phase}). Reset it to play again.`
          );
        }
        cancelLoop();
        if (engine.phase === "idle") {
          startBrickBreaker(engine);
        }
        if (engine.phase === "ready") {
          launch();
        }
        if (engine.phase === "paused") {
          resumeBrickBreaker(engine);
        }

        const still: BrickBreakerInput = { left: false, pointerX: null, right: false };
        const events: BrickBreakerEvent[] = [];
        for (let frame = 0; frame < frames && engine.phase === "playing"; frame += 1) {
          events.push(...advanceBrickBreaker(engine, still, BRICK_BREAKER_FIXED_STEP));
        }
        if (engine.phase === "playing" && !context.options().stepMode) {
          pauseBrickBreaker(engine);
        }
        paint();
        publish(getAnnouncement(events, engine) ?? `Advanced ${frames} frames.`);
      },
      /** Button and Space: start, launch, pause, resume or restart, by status. */
      primary,
      /** A press on the playfield starts, then launches. */
      activate: () => {
        if (engine.phase === "idle") {
          startGame();
        } else if (engine.phase === "ready") {
          launchGame();
        }
      },
      /** Pauses because the page was hidden. */
      hide: () =>
        pauseGame(undefined, "Game paused because this tab is hidden.", "hidden"),
      keyDown: (event: KeyboardEvent) => {
        const key = event.key.toLowerCase();
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
          return;
        }
        if (event.repeat && NON_REPEAT_KEYS.has(key)) {
          if (isPrimaryActionKey(key, engine.phase)) {
            event.preventDefault();
          }
          return;
        }

        const canMove = engine.phase === "ready" || engine.phase === "playing";
        const direction = MOVEMENT_KEYS[key];
        let handled = false;
        if (direction && canMove) {
          input.pointerX = null;
          input[direction] = true;
          handled = true;
        } else if (isPrimaryActionKey(key, engine.phase)) {
          primary(event);
          handled = true;
        }
        if (handled) {
          event.preventDefault();
        }
      },
      keyUp: (event: KeyboardEvent) => {
        const direction = MOVEMENT_KEYS[event.key.toLowerCase()];
        const wasHeld = direction ? input[direction] : false;
        if (direction) {
          input[direction] = false;
        }
        if (wasHeld) {
          event.preventDefault();
        }
      },
      pointerDown: (event: PointerEvent, el: HTMLElement) => {
        if (event.button !== 0) {
          return;
        }
        el.focus();
        activePointer = event.pointerId;
        capturePointer(el, event.pointerId);
        updatePointer(event, el);

        if (engine.phase === "idle" && event.pointerType !== "mouse") {
          startGame(event);
          updatePointer(event, el);
        }
        if (engine.phase === "ready") {
          launchGame(event);
        }
      },
      pointerMove: (event: PointerEvent, el: HTMLElement) => {
        if (event.pointerType === "mouse" || activePointer === event.pointerId) {
          updatePointer(event, el);
        }
      },
      pointerLeave: () => {
        if (activePointer === null) {
          input.pointerX = null;
        }
      },
      pointerUp: (event: PointerEvent, el: HTMLElement) => {
        releaseCapturedPointer(el, event.pointerId);
        clearPointer(event.pointerId);
      },
      clearPointer,
      releasePointer: (el: HTMLElement) => {
        if (activePointer !== null) {
          releaseCapturedPointer(el, activePointer);
        }
        activePointer = null;
      },
      clearHeldInput,
      /**
       * Registers a board's painter. The loop runs only while a board is on
       * the page; removing the last one stops it.
       */
      attachBoard: (painter: () => void) => {
        painters.add(painter);
        boards += 1;
        scheduleFrame();
        return () => {
          painters.delete(painter);
          boards -= 1;
          if (boards === 0) {
            cancelLoop();
          }
        };
      },
      /** Paints the current frame on a canvas. */
      draw: (canvas: HTMLCanvasElement, colors: CanvasColors) =>
        drawBrickBreaker(canvas, engine, colors),
    };
  },
  slots: (slot) => ({
    root: slot<Record<never, never>, BrickBreakerHud>({
      state: (state) => ({
        announcement: state.announcement,
        lives: state.lives,
        score: state.score,
        status: state.status,
      }),
      attrs: (state) => ({ "data-status": state.status }),
    }),
    playfield: slot({
      attrs: () => ({
        type: "button",
        "aria-keyshortcuts": "ArrowLeft ArrowRight A D Space P Escape R",
      }),
      on: {
        blur: (_event, { api }) => api.clearHeldInput(),
        click: (_event, { api }) => api.activate(),
        keydown: (event, { api }) => api.keyDown(event as KeyboardEvent),
        keyup: (event, { api }) => api.keyUp(event as KeyboardEvent),
        lostpointercapture: (event, { api }) =>
          api.clearPointer((event as PointerEvent).pointerId),
        pointercancel: (event, { api }) =>
          api.clearPointer((event as PointerEvent).pointerId),
        pointerdown: (event, { api, el }) =>
          api.pointerDown(event as PointerEvent, el as HTMLElement),
        pointerleave: (_event, { api }) => api.pointerLeave(),
        pointermove: (event, { api, el }) =>
          api.pointerMove(event as PointerEvent, el as HTMLElement),
        pointerup: (event, { api, el }) =>
          api.pointerUp(event as PointerEvent, el as HTMLElement),
      },
      bind: (el, part) => () => part.api.releasePointer(el),
    }),
    canvas: slot({
      attrs: () => ({
        width: String(BRICK_BREAKER_BOARD_WIDTH),
        height: String(BRICK_BREAKER_BOARD_HEIGHT),
      }),
      bind: (el, part) => {
        const canvas = el as HTMLCanvasElement;
        let colors = FALLBACK_COLORS;
        const paint = () => part.api.draw(canvas, colors);
        const refresh = () => {
          colors = readCanvasColors(canvas);
          configureCanvas(canvas);
          paint();
        };
        const onVisibility = () => {
          if (document.visibilityState === "hidden") {
            part.api.hide();
          }
        };

        const detach = part.api.attachBoard(paint);
        refresh();
        window.addEventListener("resize", refresh);
        document.addEventListener("visibilitychange", onVisibility);
        const themeObserver =
          typeof MutationObserver === "undefined"
            ? null
            : new MutationObserver(refresh);
        themeObserver?.observe(document.documentElement, {
          attributeFilter: ["class", "data-theme", "style"],
          attributes: true,
        });

        return () => {
          detach();
          window.removeEventListener("resize", refresh);
          document.removeEventListener("visibilitychange", onVisibility);
          themeObserver?.disconnect();
        };
      },
    }),
  }),
  agent: {
    actions: ["start", "pause", "moveLeft", "moveRight", "reset", "step"],
  },
});
