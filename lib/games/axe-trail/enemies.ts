// Axe Trail enemies: how each kind moves. Hits and contact damage live in
// the engine; this file only moves bodies.

import { TILE } from "@/lib/games/axe-trail/levels";
import {
  centerX,
  centerY,
  type Enemy,
  type EnemyKind,
  emit,
  type GameState,
  GRAVITY,
  inLiquid,
  isOneWayTile,
  isSolidTile,
  MAX_FALL,
  moveBody,
  STEP,
  standingOn,
  tileAt,
} from "@/lib/games/axe-trail/world";

interface EnemySpec {
  /** The axe passes through it (falling rocks). */
  armored?: true;
  /** Hangs from the top of its tile instead of standing at the bottom. */
  ceiling?: true;
  /** Flies, so water and lava don't drown it. */
  flies?: true;
  h: number;
  hp: number;
  w: number;
}

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  bat: { ceiling: true, flies: true, h: 8, hp: 1, w: 12 },
  frog: { h: 10, hp: 1, w: 14 },
  gnats: { flies: true, h: 12, hp: 1, w: 14 },
  rock: { armored: true, ceiling: true, flies: true, h: 12, hp: 1, w: 12 },
  stumpling: { h: 14, hp: 1, w: 12 },
  thornback: { h: 10, hp: 2, w: 14 },
};

export const ENEMY_CHARS: Record<string, EnemyKind> = {
  b: "thornback",
  f: "frog",
  g: "gnats",
  r: "rock",
  s: "stumpling",
  v: "bat",
};

const WALK_SPEED: Partial<Record<EnemyKind, number>> = {
  stumpling: 24,
  thornback: 18,
};

const FROG_REST_FRAMES = 70;
const FROG_SIGHT = 112;
const FROG_HOP_SPEED = 70;
const FROG_HOP_VELOCITY = 230;

export function createEnemy(
  id: number,
  kind: EnemyKind,
  tx: number,
  ty: number
): Enemy {
  const spec = ENEMY_SPECS[kind];
  const x = tx * TILE + (TILE - spec.w) / 2;
  const y = spec.ceiling ? ty * TILE : (ty + 1) * TILE - spec.h;
  return {
    alive: true,
    dir: -1,
    flash: 0,
    h: spec.h,
    hp: spec.hp,
    id,
    kind,
    knock: 0,
    lastHitSerial: -1,
    ox: x,
    oy: y,
    phase: 0,
    t: 0,
    vx: 0,
    vy: 0,
    w: spec.w,
    x,
    y,
  };
}

const flip = (e: Enemy) => {
  e.dir = e.dir > 0 ? -1 : 1;
};

function fall(state: GameState, e: Enemy) {
  e.vy = Math.min(e.vy + GRAVITY * STEP, MAX_FALL);
  const move = moveBody(state, e, e.vx * STEP, e.vy * STEP);
  if (move.landed) {
    e.vy = 0;
  }
  return move;
}

/** Walkers pace their patch of ground and turn at walls and ledges. */
function walk(state: GameState, e: Enemy): void {
  if (e.knock > 0) {
    e.knock -= 1;
  } else {
    e.vx = e.dir * (WALK_SPEED[e.kind] ?? 20);
  }
  const move = fall(state, e);
  if (e.knock > 0) {
    return;
  }
  if (move.hitWall) {
    flip(e);
    return;
  }
  if (move.landed || standingOn(state, e)) {
    const aheadX = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
    const below = Math.floor((e.y + e.h + 1) / TILE);
    const ch = tileAt(state, Math.floor(aheadX / TILE), below);
    if (!(isSolidTile(ch) || isOneWayTile(ch))) {
      flip(e);
    }
  }
}

/** Frogs sit, then hop at the orc when it comes close. */
function hop(state: GameState, e: Enemy): void {
  const p = state.player;
  const grounded = standingOn(state, e);
  if (grounded && e.knock === 0) {
    e.vx = 0;
    const near =
      Math.abs(centerX(p) - centerX(e)) < FROG_SIGHT &&
      Math.abs(p.y - e.y) < TILE * 3;
    if (near && e.t % FROG_REST_FRAMES === 0) {
      e.dir = centerX(p) < centerX(e) ? -1 : 1;
      e.vx = e.dir * FROG_HOP_SPEED;
      e.vy = -FROG_HOP_VELOCITY;
    }
  }
  e.knock = Math.max(0, e.knock - 1);
  fall(state, e);
}

/** Gnat swarms drift in a slow loop around where they started. */
function swarm(_state: GameState, e: Enemy): void {
  e.x = e.ox + Math.sin(e.t * 0.025) * 36;
  e.y = e.oy + Math.sin(e.t * 0.08) * 10;
  e.dir = Math.cos(e.t * 0.025) > 0 ? 1 : -1;
}

// Falling rocks: hang, shake when the orc walks under, drop, then grow back.
export const ROCK_IDLE = 0;
export const ROCK_WARN = 1;
export const ROCK_FALL = 2;
export const ROCK_GONE = 3;
export const ROCK_WARN_FRAMES = 24;
const ROCK_BACK_FRAMES = 120;
const ROCK_TRIGGER = 20;

const setPhase = (e: Enemy, phase: number) => {
  e.phase = phase;
  e.t = 0;
};

function rockFall(state: GameState, e: Enemy): void {
  e.vy = Math.min(e.vy + GRAVITY * STEP, MAX_FALL);
  const move = moveBody(state, e, 0, e.vy * STEP);
  const lost = e.y > state.level.height * TILE;
  if (move.landed || lost || inLiquid(state, e)) {
    emit(state, "rock", centerX(e), e.y + e.h);
    setPhase(e, ROCK_GONE);
  }
}

function drop(state: GameState, e: Enemy): void {
  const p = state.player;
  if (e.phase === ROCK_IDLE) {
    const under = Math.abs(centerX(p) - centerX(e)) < ROCK_TRIGGER;
    if (under && p.y > e.y) {
      setPhase(e, ROCK_WARN);
    }
  } else if (e.phase === ROCK_WARN) {
    if (e.t >= ROCK_WARN_FRAMES) {
      e.vy = 0;
      setPhase(e, ROCK_FALL);
    }
  } else if (e.phase === ROCK_FALL) {
    rockFall(state, e);
  } else if (e.t >= ROCK_BACK_FRAMES) {
    e.x = e.ox;
    e.y = e.oy;
    setPhase(e, ROCK_IDLE);
  }
}

// Cinder bats: hang until the orc comes near, swoop down and across in an
// arc, then hang where they ended up for a moment before the next swoop.
export const BAT_HANG = 0;
export const BAT_SWOOP = 1;
const BAT_SWOOP_FRAMES = 70;
const BAT_SWOOP_ACROSS = 112;
const BAT_REST_FRAMES = 50;
const BAT_SIGHT = 88;

function swoop(state: GameState, e: Enemy): void {
  const p = state.player;
  if (e.phase === BAT_SWOOP) {
    const k = Math.min(1, e.t / BAT_SWOOP_FRAMES);
    e.x = e.ox + e.dir * k * BAT_SWOOP_ACROSS;
    e.y = e.oy + Math.sin(Math.PI * k) * e.vy;
    if (k >= 1) {
      e.ox = e.x;
      setPhase(e, BAT_HANG);
    }
    return;
  }
  const dx = centerX(p) - centerX(e);
  const below = centerY(p) - centerY(e);
  const near = Math.abs(dx) < BAT_SIGHT && below > 0 && below < TILE * 6;
  if (near && e.t >= BAT_REST_FRAMES) {
    e.dir = dx < 0 ? -1 : 1;
    // The dive's depth, kept in vy while swooping.
    e.vy = Math.min(Math.max(below, TILE * 2), TILE * 5);
    setPhase(e, BAT_SWOOP);
  }
}

/** Contact hurts, except a rock that is not falling. */
export const enemyHarms = (e: Enemy) =>
  e.kind !== "rock" || e.phase === ROCK_FALL;

/** The axe can hit it. */
export const enemyChoppable = (e: Enemy) =>
  ENEMY_SPECS[e.kind].armored !== true;

/** Drowns in water and lava. */
export const enemyDrowns = (e: Enemy) => ENEMY_SPECS[e.kind].flies !== true;

const MOVERS: Record<EnemyKind, (state: GameState, e: Enemy) => void> = {
  bat: swoop,
  frog: hop,
  gnats: swarm,
  rock: drop,
  stumpling: walk,
  thornback: walk,
};

export function moveEnemy(state: GameState, e: Enemy): void {
  MOVERS[e.kind](state, e);
}
