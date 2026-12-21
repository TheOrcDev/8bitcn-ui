// Axe Trail enemies: how each kind moves. Hits and contact damage live in
// the engine; this file only moves bodies.

import { TILE } from "@/lib/games/axe-trail/levels";
import {
  centerX,
  type Enemy,
  type EnemyKind,
  type GameState,
  GRAVITY,
  isOneWayTile,
  isSolidTile,
  MAX_FALL,
  moveBody,
  STEP,
  standingOn,
  tileAt,
} from "@/lib/games/axe-trail/world";

interface EnemySpec {
  h: number;
  hp: number;
  w: number;
}

export const ENEMY_SPECS: Record<EnemyKind, EnemySpec> = {
  frog: { h: 10, hp: 1, w: 14 },
  gnats: { h: 12, hp: 1, w: 14 },
  stumpling: { h: 14, hp: 1, w: 12 },
  thornback: { h: 10, hp: 2, w: 14 },
};

export const ENEMY_CHARS: Record<string, EnemyKind> = {
  b: "thornback",
  f: "frog",
  g: "gnats",
  s: "stumpling",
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
  const y = (ty + 1) * TILE - spec.h;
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

const MOVERS: Record<EnemyKind, (state: GameState, e: Enemy) => void> = {
  frog: hop,
  gnats: swarm,
  stumpling: walk,
  thornback: walk,
};

export function moveEnemy(state: GameState, e: Enemy): void {
  MOVERS[e.kind](state, e);
}
