/**
 * enemy-health-display: the UI SDK primitive behind EnemyHealthDisplay, and
 * the enemy cards of the gaming blocks (duel-block and friends). An enemy's
 * name, level and HP, with the same HP api as hud-bar.
 *
 * Options
 * - `name` and `level`: who the enemy is.
 * - HP: `value` + `onValueChange(value, details)` (controlled), `defaultValue`,
 *   or `reading` (follows the game, see hud-bar), `max` (default 100) and
 *   `lowThreshold` (a percent, default 30).
 *
 * State (all of it in the agent snapshot)
 * - `name`, `level`, `value` (HP, clamped to 0…max), `min` (0), `max`,
 *   `percent`, `low` and `defeated` (HP at 0).
 *
 * Api, and the agent's actions
 * - `setValue(hp)`, `damage(amount)`, `heal(amount?)`, as in hud-bar.
 *
 * Slots
 * - `root`: a group named by its `label` (the enemy's name), so the agent
 *   lists it under that name. Gets `data-low` and `data-defeated`.
 * - `label`, `level`, `health` (the "850/1000" text, hidden from screen
 *   readers since the bar reads it), `bar` (the progressbar) and `indicator`.
 */
import { definePrimitive } from "@ui-sdk/core";

import {
  createHudApi,
  type HudBarOptions,
  type HudReading,
  type HudState,
  hudAttrs,
  hudPartState,
  initialHud,
  syncHud,
} from "@/components/ui/8bit/primitives/hud-bar";

export interface EnemyHealthOptions extends HudBarOptions {
  level?: number;
  name?: string;
}

export interface EnemyHealthState extends HudState {
  defeated: boolean;
  level: number | null;
  name: string;
}

export interface EnemyHealthPartState extends HudReading {
  defeated: boolean;
  level: number | null;
  name: string;
}

const levelOf = (level: number | undefined) =>
  typeof level === "number" && Number.isFinite(level) ? level : null;

function partState(state: EnemyHealthState): EnemyHealthPartState {
  return {
    ...hudPartState(state),
    defeated: state.empty,
    level: state.level,
    name: state.name,
  };
}

function enemyAttrs(state: EnemyHealthState) {
  return {
    ...hudAttrs(state),
    "data-defeated": state.empty ? "" : undefined,
  };
}

const labelId = (id: string) => `${id}-name`;

export const enemyHealthDisplay = definePrimitive({
  name: "enemy-health-display",
  options: {
    name: "string",
    level: "number",
    value: "number",
    defaultValue: "number",
    reading: "number",
    max: "number",
    lowThreshold: "number",
    onValueChange: "callback",
  },
  // Every key here shows in the agent snapshot.
  controlled: ["name", "level", "value", "percent", "low", "defeated"],
  state: (options: EnemyHealthOptions): EnemyHealthState => {
    const hud = initialHud(options);
    return {
      ...hud,
      name: options.name ?? "",
      level: levelOf(options.level),
      defeated: hud.empty,
    };
  },
  sync: (options) => ({
    ...syncHud(options),
    name: options.name ?? "",
    level: levelOf(options.level),
  }),
  api: (context) => {
    const hud = createHudApi(context);
    // `defeated` follows `empty`, which the HUD api keeps current.
    const { store } = context;
    const follow = () => {
      const { empty, defeated } = store.get();
      if (empty !== defeated) {
        store.set({ defeated: empty });
      }
    };
    context.onDestroy(store.subscribe(follow));
    return hud;
  },
  agent: { actions: ["setValue", "damage", "heal"] },
  slots: (slot) => ({
    root: slot<object, EnemyHealthPartState>({
      role: "group",
      state: partState,
      attrs: (state, { id }) => ({
        "aria-labelledby": labelId(id),
        ...enemyAttrs(state),
      }),
    }),
    label: slot<object, EnemyHealthPartState>({
      state: partState,
      attrs: (state, { id }) => ({ id: labelId(id), ...enemyAttrs(state) }),
    }),
    level: slot<object, EnemyHealthPartState>({
      state: partState,
      attrs: enemyAttrs,
    }),
    health: slot<object, EnemyHealthPartState>({
      state: partState,
      attrs: (state) => ({ ...enemyAttrs(state), "aria-hidden": "true" }),
    }),
    bar: slot<object, EnemyHealthPartState>({
      role: "progressbar",
      state: partState,
      attrs: (state, { id }) => ({
        "aria-labelledby": labelId(id),
        "aria-valuemin": "0",
        "aria-valuemax": String(state.max),
        "aria-valuenow": String(state.value),
        "aria-valuetext": `${state.value} of ${state.max} HP`,
        ...enemyAttrs(state),
        style: `--hud-bar-value:${state.percent}%`,
      }),
    }),
    indicator: slot<object, EnemyHealthPartState>({
      state: partState,
      attrs: enemyAttrs,
    }),
  }),
});
