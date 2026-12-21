// Axe Trail world: the game state's shape, the tuning numbers, and the tile
// grid helpers (collision, hazards, breakable and sinking tiles). No DOM.

import {
  type BiomeId,
  type ParsedLevel,
  TILE,
} from "@/lib/games/axe-trail/levels";

export const STEP = 1 / 60;
export const MAX_FRAME_DELTA = 0.05;

export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 180;

export const RUN_SPEED = 96;
export const GROUND_ACCEL = 900;
export const AIR_ACCEL = 700;
export const GROUND_DECEL = 1200;
export const GRAVITY = 900;
export const JUMP_VELOCITY = 300;
export const JUMP_CUT_VELOCITY = 120;
export const MAX_FALL = 300;
export const COYOTE_FRAMES = 6;
export const JUMP_BUFFER_FRAMES = 6;

export const ATTACK_WINDUP = 3;
export const ATTACK_ACTIVE = 5;
export const ATTACK_RECOVER = 8;
export const ATTACK_FRAMES = ATTACK_WINDUP + ATTACK_ACTIVE + ATTACK_RECOVER;

export const DASH_FRAMES = 12;
export const DASH_SPEED = 400;
export const DASH_COOLDOWN_FRAMES = 18;

export const HURT_INVULN_FRAMES = 60;
export const HURT_STUN_FRAMES = 12;
export const SHARDS_PER_HEART = 50;

export const PLAYER_WIDTH = 10;
export const PLAYER_HEIGHT = 16;

export const EPSILON = 0.001;
export const PIT_MARGIN = 32;

export interface Box {
  h: number;
  w: number;
  x: number;
  y: number;
}

export interface GameInput {
  attackPressed: boolean;
  dashPressed: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  left: boolean;
  right: boolean;
}

export const createInput = (): GameInput => ({
  attackPressed: false,
  dashPressed: false,
  jumpHeld: false,
  jumpPressed: false,
  left: false,
  right: false,
});

/** Clears the one-shot presses once a step has seen them. */
export function consumePresses(input: GameInput): void {
  input.attackPressed = false;
  input.dashPressed = false;
  input.jumpPressed = false;
}

export type GameEventType =
  | "checkpoint"
  | "crate"
  | "crumble"
  | "dash"
  | "gameover"
  | "hit"
  | "hurt"
  | "jump"
  | "kill"
  | "land"
  | "meat"
  | "respawn"
  | "roar"
  | "rock"
  | "slam"
  | "rune"
  | "shard"
  | "bossdown"
  | "splash"
  | "swing"
  | "wall"
  | "won";

export interface GameEvent {
  type: GameEventType;
  x: number;
  y: number;
}

export interface Player extends Box {
  attack: number;
  attackSerial: number;
  coyote: number;
  dash: number;
  dashCooldown: number;
  dashUsed: boolean;
  facing: 1 | -1;
  grounded: boolean;
  invuln: number;
  jumpBuffer: number;
  stun: number;
  vx: number;
  vy: number;
}

export type EnemyKind =
  | "stumpling"
  | "thornback"
  | "frog"
  | "gnats"
  | "rock"
  | "bat"
  | "warden"
  | "wave";

export interface Enemy extends Box {
  alive: boolean;
  dir: 1 | -1;
  flash: number;
  hp: number;
  id: number;
  kind: EnemyKind;
  knock: number;
  lastHitSerial: number;
  /** Where it spawned (flyers circle around it). */
  ox: number;
  oy: number;
  /** What a falling rock or swooping bat is doing (see enemies.ts). */
  phase: number;
  t: number;
  vx: number;
  vy: number;
}

export type PickupKind = "shard" | "meat" | "rune";

export interface Pickup extends Box {
  id: number;
  kind: PickupKind;
  taken: boolean;
}

export type GameStatus = "playing" | "won" | "gameover";

export interface GameOptions {
  /** 3 by default; 5 with the extra hearts assist. */
  maxHearts: number;
  /** Pits send you back without costing a heart. */
  safePits: boolean;
}

/** A sinking log or crumbling ledge that has been stood on. */
export interface FragileTile {
  ch: string;
  /** Frames until it comes back, once gone. */
  gone: number;
  /** Frames since it was first stood on. */
  t: number;
}

export interface GameState {
  biome: BiomeId;
  camera: { x: number; y: number };
  /** Chop-dash is learned in Bog Hollow. */
  canDash: boolean;
  checkpoint: { x: number; y: number };
  checkpointsReached: Set<number>;
  enemies: Enemy[];
  events: GameEvent[];
  fragile: Map<number, FragileTile>;
  frame: number;
  goal: Box;
  hearts: number;
  level: ParsedLevel;
  maxHearts: number;
  options: GameOptions;
  pickups: Pickup[];
  player: Player;
  runes: number;
  runesTotal: number;
  shake: number;
  shards: number;
  status: GameStatus;
  /** Mutable tile grid (crates and walls break, logs sink). */
  tiles: string[][];
  time: number;
}

export const DEFAULT_OPTIONS: GameOptions = { maxHearts: 3, safePits: false };

// --- Small helpers -----------------------------------------------------------

export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const centerX = (b: Box) => b.x + b.w / 2;
export const centerY = (b: Box) => b.y + b.h / 2;

export const approach = (value: number, target: number, delta: number) =>
  value < target
    ? Math.min(value + delta, target)
    : Math.max(value - delta, target);

export function emit(
  state: GameState,
  type: GameEventType,
  x: number,
  y: number
): void {
  state.events.push({ type, x, y });
}

// --- Tiles ------------------------------------------------------------------

const SOLID_TILES = new Set(["#", "C", "H", "x", "m"]);
const ONE_WAY_TILES = new Set(["=", "_"]);
const LIQUID_TILES = new Set(["~", "L"]);

/** Frames a fragile tile holds once stood on, and frames until it returns. */
export const FRAGILE_TIMING: Readonly<
  Record<string, { hold: number; back: number }>
> = {
  _: { back: 150, hold: 45 },
  m: { back: 180, hold: 30 },
};

export const isSolidTile = (ch: string) => SOLID_TILES.has(ch);
export const isOneWayTile = (ch: string) => ONE_WAY_TILES.has(ch);
export const isLiquidTile = (ch: string) => LIQUID_TILES.has(ch);

export function tileAt(state: GameState, tx: number, ty: number): string {
  if (tx < 0 || tx >= state.level.width) {
    return "#";
  }
  if (ty < 0 || ty >= state.level.height) {
    return ".";
  }
  return state.tiles[ty][tx];
}

/** Visits each tile a box covers; stop early by returning true. */
export function boxTiles(
  body: Box,
  visit: (tx: number, ty: number) => boolean | undefined
): void {
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPSILON) / TILE);
  const top = Math.floor(body.y / TILE);
  const bottom = Math.floor((body.y + body.h - EPSILON) / TILE);
  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (visit(tx, ty)) {
        return;
      }
    }
  }
}

export interface MoveResult {
  hitCeiling: boolean;
  hitWall: boolean;
  landed: boolean;
}

/** Moves a box sideways; stops it at the first solid tile. */
function moveX(state: GameState, body: Box, dx: number): boolean {
  body.x += dx;
  if (dx === 0) {
    return false;
  }
  const top = Math.floor(body.y / TILE);
  const bottom = Math.floor((body.y + body.h - EPSILON) / TILE);
  const col =
    dx > 0
      ? Math.floor((body.x + body.w - EPSILON) / TILE)
      : Math.floor(body.x / TILE);
  for (let row = top; row <= bottom; row++) {
    if (isSolidTile(tileAt(state, col, row))) {
      body.x = dx > 0 ? col * TILE - body.w : (col + 1) * TILE;
      return true;
    }
  }
  return false;
}

/** Moves a box down; lands on solid tiles and on one-way tops it was above. */
function moveDown(state: GameState, body: Box, dy: number): boolean {
  const previousBottom = body.y + body.h;
  body.y += dy;
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPSILON) / TILE);
  const row = Math.floor((body.y + body.h - EPSILON) / TILE);
  for (let col = left; col <= right; col++) {
    const ch = tileAt(state, col, row);
    const oneWayHit =
      isOneWayTile(ch) && previousBottom <= row * TILE + EPSILON;
    if (isSolidTile(ch) || oneWayHit) {
      body.y = row * TILE - body.h;
      return true;
    }
  }
  return false;
}

/** Moves a box up; bumps its head on solid tiles. */
function moveUp(state: GameState, body: Box, dy: number): boolean {
  body.y += dy;
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPSILON) / TILE);
  const row = Math.floor(body.y / TILE);
  for (let col = left; col <= right; col++) {
    if (isSolidTile(tileAt(state, col, row))) {
      body.y = (row + 1) * TILE;
      return true;
    }
  }
  return false;
}

/** Moves a box through the tile grid, x first, then y. */
export function moveBody(
  state: GameState,
  body: Box,
  dx: number,
  dy: number
): MoveResult {
  const hitWall = moveX(state, body, dx);
  const landed = dy > 0 && moveDown(state, body, dy);
  const hitCeiling = dy < 0 && moveUp(state, body, dy);
  return { hitCeiling, hitWall, landed };
}

/** The tiles right under a box's feet, when its feet sit on a tile edge. */
export function tilesUnderFeet(body: Box): { tx: number; ty: number }[] {
  const feet = body.y + body.h;
  if (Math.abs(feet - Math.round(feet / TILE) * TILE) > EPSILON) {
    return [];
  }
  const ty = Math.round(feet / TILE);
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPSILON) / TILE);
  const out: { tx: number; ty: number }[] = [];
  for (let tx = left; tx <= right; tx++) {
    out.push({ tx, ty });
  }
  return out;
}

/** True when the box stands on something (solid or a one-way top). */
export function standingOn(state: GameState, body: Box): boolean {
  return tilesUnderFeet(body).some(({ tx, ty }) => {
    const ch = tileAt(state, tx, ty);
    return isSolidTile(ch) || isOneWayTile(ch);
  });
}

/** True when the lower half of a box is in bog water or lava. */
export function inLiquid(state: GameState, body: Box): boolean {
  let wet = false;
  const feet = {
    h: body.h / 2,
    w: body.w - 4,
    x: body.x + 2,
    y: body.y + body.h / 2,
  };
  boxTiles(feet, (tx, ty) => {
    wet = isLiquidTile(tileAt(state, tx, ty));
    return wet;
  });
  return wet;
}

// --- Fragile tiles -----------------------------------------------------------

const tileKey = (state: GameState, tx: number, ty: number) =>
  ty * state.level.width + tx;

/** Starts the timer on fragile tiles under a body that just stood on them. */
export function touchFragile(state: GameState, body: Box): void {
  for (const { tx, ty } of tilesUnderFeet(body)) {
    const ch = tileAt(state, tx, ty);
    const key = tileKey(state, tx, ty);
    if (FRAGILE_TIMING[ch] && !state.fragile.has(key)) {
      state.fragile.set(key, { ch, gone: 0, t: 0 });
      if (ch === "m") {
        emit(state, "crumble", (tx + 0.5) * TILE, ty * TILE);
      }
    }
  }
}

/** Sinks or crumbles stood-on tiles, and brings them back later. */
export function updateFragile(state: GameState): void {
  for (const [key, tile] of state.fragile) {
    const tx = key % state.level.width;
    const ty = Math.floor(key / state.level.width);
    const timing = FRAGILE_TIMING[tile.ch];
    if (tile.gone > 0) {
      tile.gone -= 1;
      const spot = { h: TILE, w: TILE, x: tx * TILE, y: ty * TILE };
      if (tile.gone === 0 && overlaps(state.player, spot)) {
        tile.gone = 1;
      } else if (tile.gone === 0) {
        state.tiles[ty][tx] = tile.ch;
        state.fragile.delete(key);
      }
      continue;
    }
    tile.t += 1;
    if (tile.t >= timing.hold) {
      state.tiles[ty][tx] = ".";
      tile.gone = timing.back;
    }
  }
}

/** Breaks a whole cracked wall (every cracked tile touching this one). */
export function breakWall(state: GameState, tx: number, ty: number): void {
  const stack = [{ tx, ty }];
  while (stack.length > 0) {
    const cell = stack.pop();
    if (!cell || tileAt(state, cell.tx, cell.ty) !== "x") {
      continue;
    }
    state.tiles[cell.ty][cell.tx] = ".";
    stack.push(
      { tx: cell.tx + 1, ty: cell.ty },
      { tx: cell.tx - 1, ty: cell.ty },
      { tx: cell.tx, ty: cell.ty + 1 },
      { tx: cell.tx, ty: cell.ty - 1 }
    );
  }
  emit(state, "wall", tx * TILE + TILE / 2, ty * TILE + TILE / 2);
}
