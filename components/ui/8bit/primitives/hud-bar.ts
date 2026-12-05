/**
 * hud-bar: the UI SDK primitive behind HealthBar, ManaBar and XpBar, and the
 * gaming blocks built on them (duel-block, character-sheet, game-progress,
 * player-profile-card). A read-out of a game stat that the game, the player or
 * an agent can change.
 *
 * Options
 * - `value` + `onValueChange(value, details)`: controlled. `details.reason` is
 *   "damage", "heal" or "set-value"; `details.source` is "agent" for agents.
 * - `defaultValue`: uncontrolled start.
 * - `reading`: the latest value the game reported, for a bar that mirrors game
 *   state without owning it. The bar starts at it and jumps to it whenever it
 *   changes; damage or heals in between stay until the next reading. The 8bit
 *   wrappers pass their `value` prop here unless `onValueChange` is given.
 * - `max` (default 100) and `lowThreshold` (a percent, default 30).
 *
 * State (all of it in the agent snapshot)
 * - `value` (clamped to 0…max), `min` (0), `max`, `percent` (0–100),
 *   `low` (percent at or under `lowThreshold`), `empty` and `full`.
 *
 * Api, and the agent's actions
 * - `setValue(value)`, `damage(amount)`, `heal(amount?)`; `heal()` without an
 *   amount refills to `max`. Every change goes through `createChange`.
 *
 * Slots
 * - `frame`: the outer element; its render functions get the state.
 * - `root`: the progressbar. Name it with `aria-label`.
 * - `indicator`: the fill.
 * Each part gets `data-low`, `data-empty` and `data-full`; the root also gets
 * a `--hud-bar-value` percent for styles that follow the value.
 */
import {
  type ChangeDetails,
  createChange,
  definePrimitive,
  type PrimitiveContext,
} from "@ui-sdk/core";

export type HudBarReason = "damage" | "heal" | "set-value";

export interface HudBarOptions {
  defaultValue?: number;
  /** Percent at or under which the bar reads `low`. Defaults to 30. */
  lowThreshold?: number;
  /** Defaults to 100. */
  max?: number;
  onValueChange?: (value: number, details: ChangeDetails<HudBarReason>) => void;
  reading?: number;
  value?: number;
}

/** What the bar knows, derived from `value`, `max` and `lowThreshold`. */
export interface HudReading {
  empty: boolean;
  full: boolean;
  low: boolean;
  max: number;
  min: number;
  percent: number;
  value: number;
}

export interface HudState extends HudReading {
  lowThreshold: number;
}

export const HUD_DEFAULT_MAX = 100;
export const HUD_DEFAULT_LOW_THRESHOLD = 30;

const PERCENT_PRECISION = 100;

function finiteOr(value: number | undefined, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** `max` from options: a positive finite number, or 100. */
export function hudMax(max: number | undefined) {
  const value = finiteOr(max, HUD_DEFAULT_MAX);
  return value > 0 ? value : HUD_DEFAULT_MAX;
}

export function clampHud(value: number, max: number) {
  return Math.min(max, Math.max(0, value));
}

/** The derived state for a value: clamped value, percent, low, empty, full. */
export function readHud(
  value: number,
  max: number,
  lowThreshold: number
): HudReading {
  const clamped = clampHud(value, max);
  const percent =
    Math.round((clamped / max) * 100 * PERCENT_PRECISION) / PERCENT_PRECISION;
  return {
    value: clamped,
    min: 0,
    max,
    percent,
    low: percent <= lowThreshold,
    empty: clamped <= 0,
    full: clamped >= max,
  };
}

/** The first state of a HUD value, from options. */
export function initialHud(options: HudBarOptions): HudState {
  const max = hudMax(options.max);
  const lowThreshold = finiteOr(
    options.lowThreshold,
    HUD_DEFAULT_LOW_THRESHOLD
  );
  const start = finiteOr(
    options.value ?? options.reading ?? options.defaultValue,
    0
  );
  return { ...readHud(start, max, lowThreshold), lowThreshold };
}

/** `sync` for HUD options: bounds always, the value only when controlled. */
export function syncHud(options: HudBarOptions): Partial<HudState> {
  const max = hudMax(options.max);
  const synced: Partial<HudState> = {
    max,
    lowThreshold: finiteOr(options.lowThreshold, HUD_DEFAULT_LOW_THRESHOLD),
  };
  if (options.value !== undefined) {
    synced.value = clampHud(finiteOr(options.value, 0), max);
  }
  return synced;
}

/** Data attributes every HUD part carries. */
export function hudAttrs(state: HudReading) {
  return {
    "data-low": state.low ? "" : undefined,
    "data-empty": state.empty ? "" : undefined,
    "data-full": state.full ? "" : undefined,
  };
}

/** What render functions and class names see. */
export function hudPartState(state: HudReading): HudReading {
  return {
    value: state.value,
    min: state.min,
    max: state.max,
    percent: state.percent,
    low: state.low,
    empty: state.empty,
    full: state.full,
  };
}

function amountOf(action: string, amount: unknown) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) {
    throw new Error(
      `${action} takes an amount of 0 or more, not ${JSON.stringify(amount) ?? "nothing"}.`
    );
  }
  return amount;
}

function numberOf(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(
      `setValue takes a number, not ${JSON.stringify(value) ?? "nothing"}.`
    );
  }
  return value;
}

// biome-ignore lint/suspicious/noExplicitAny: shared by primitives with different slots
type HudContext = PrimitiveContext<HudBarOptions, HudState, any>;

/**
 * The HUD api, shared with enemy-health-display: `setValue`, `damage` and
 * `heal`, plus `reading` and derived state kept current.
 */
export function createHudApi(context: HudContext) {
  const change = createChange(context);
  const { store } = context;

  // Keep percent, low, empty and full in step with value, max and threshold.
  const derive = () => {
    const state = store.get();
    const next = readHud(state.value, state.max, state.lowThreshold);
    const stale = (Object.keys(next) as (keyof HudReading)[]).some(
      (key) => next[key] !== state[key]
    );
    if (stale) {
      store.set(next);
    }
  };
  context.onDestroy(store.subscribe(derive));

  // An uncontrolled bar follows each new reading from the game.
  let reading = context.options().reading;
  context.onOptions((options) => {
    if (options.value !== undefined || options.reading === reading) {
      return;
    }
    reading = options.reading;
    if (reading !== undefined) {
      store.set({ value: clampHud(finiteOr(reading, 0), store.get().max) });
    }
  });

  const request = (value: number, reason: HudBarReason) =>
    change("value", clampHud(value, store.get().max), { reason });

  return {
    /** Sets the value, clamped to 0…max. */
    setValue(value: number) {
      return request(numberOf(value), "set-value");
    },
    /** Takes `amount` off the value, down to 0. */
    damage(amount: number) {
      return request(store.get().value - amountOf("damage", amount), "damage");
    },
    /** Adds `amount`, up to max; without an amount, refills to max. */
    heal(amount?: number) {
      const { value, max } = store.get();
      return request(
        amount === undefined ? max : value + amountOf("heal", amount),
        "heal"
      );
    },
  };
}

export const hudBar = definePrimitive({
  name: "hud-bar",
  options: {
    value: "number",
    defaultValue: "number",
    reading: "number",
    max: "number",
    lowThreshold: "number",
    onValueChange: "callback",
  },
  // Every key here shows in the agent snapshot.
  controlled: ["value", "percent", "low", "empty", "full"],
  state: (options: HudBarOptions): HudState => initialHud(options),
  sync: syncHud,
  api: (context) => createHudApi(context),
  agent: { actions: ["setValue", "damage", "heal"] },
  slots: (slot) => ({
    frame: slot<object, HudReading>({
      state: hudPartState,
      attrs: hudAttrs,
    }),
    root: slot<object, HudReading>({
      role: "progressbar",
      state: hudPartState,
      attrs: (state) => ({
        "aria-valuemin": "0",
        "aria-valuemax": String(state.max),
        "aria-valuenow": String(state.value),
        "aria-valuetext": `${Math.round(state.percent)}%`,
        ...hudAttrs(state),
        style: `--hud-bar-value:${state.percent}%`,
      }),
    }),
    indicator: slot<object, HudReading>({
      state: hudPartState,
      attrs: hudAttrs,
    }),
  }),
});
