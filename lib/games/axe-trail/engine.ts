// Axe Trail engine: pure game state and one fixed step, no DOM.
//
// `stepGame(state, input)` advances exactly one STEP (1/60 s). The page's
// loop feeds it from requestAnimationFrame with an accumulator, and tests
// drive it directly with scripted input, so every run is repeatable.

import {
  type BiomeId,
  type LevelDef,
  type ParsedLevel,
  parseLevel,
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

export const HURT_INVULN_FRAMES = 60;
export const HURT_STUN_FRAMES = 12;
export const SHARDS_PER_HEART = 50;

export const PLAYER_WIDTH = 10;
export const PLAYER_HEIGHT = 16;

const EPSILON = 0.001;
const PIT_MARGIN = 32;

export interface Box {
  h: number;
  w: number;
  x: number;
  y: number;
}

export interface GameInput {
  attackPressed: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  left: boolean;
  right: boolean;
}

export const createInput = (): GameInput => ({
  attackPressed: false,
  jumpHeld: false,
  jumpPressed: false,
  left: false,
  right: false,
});

/** Clears the one-shot presses once a step has seen them. */
export function consumePresses(input: GameInput): void {
  input.attackPressed = false;
  input.jumpPressed = false;
}

export type GameEventType =
  | "checkpoint"
  | "crate"
  | "gameover"
  | "hit"
  | "hurt"
  | "jump"
  | "kill"
  | "land"
  | "meat"
  | "respawn"
  | "rune"
  | "shard"
  | "swing"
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
  facing: 1 | -1;
  grounded: boolean;
  invuln: number;
  jumpBuffer: number;
  stun: number;
  vx: number;
  vy: number;
}

export type EnemyKind = "stumpling" | "thornback";

export interface Enemy extends Box {
  alive: boolean;
  dir: 1 | -1;
  flash: number;
  hp: number;
  id: number;
  kind: EnemyKind;
  knock: number;
  lastHitSerial: number;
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

export interface GameState {
  biome: BiomeId;
  camera: { x: number; y: number };
  checkpoint: { x: number; y: number };
  checkpointsReached: Set<number>;
  enemies: Enemy[];
  events: GameEvent[];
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
  /** Mutable tile grid (crates break). */
  tiles: string[][];
  time: number;
}

export const DEFAULT_OPTIONS: GameOptions = { maxHearts: 3, safePits: false };

const ENEMY_SIZE: Record<EnemyKind, { h: number; hp: number; w: number }> = {
  stumpling: { h: 14, hp: 1, w: 12 },
  thornback: { h: 10, hp: 2, w: 14 },
};

const ENEMY_SPEED: Record<EnemyKind, number> = {
  stumpling: 24,
  thornback: 18,
};

const PICKUP_KINDS: Record<string, PickupKind> = {
  M: "meat",
  o: "shard",
  R: "rune",
};

export const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

function spawnPoint(tx: number, ty: number) {
  return {
    x: tx * TILE + (TILE - PLAYER_WIDTH) / 2,
    y: (ty + 1) * TILE - PLAYER_HEIGHT,
  };
}

export function createGame(
  def: LevelDef,
  options: GameOptions = DEFAULT_OPTIONS
): GameState {
  const level = parseLevel(def);
  const start = spawnPoint(level.start.tx, level.start.ty);
  let nextId = 1;
  const enemies: Enemy[] = level.entities.map(({ ch, tx, ty }) => {
    const kind: EnemyKind = ch === "s" ? "stumpling" : "thornback";
    const size = ENEMY_SIZE[kind];
    return {
      alive: true,
      dir: -1,
      flash: 0,
      h: size.h,
      hp: size.hp,
      id: nextId++,
      kind,
      knock: 0,
      lastHitSerial: -1,
      t: 0,
      vx: 0,
      vy: 0,
      w: size.w,
      x: tx * TILE + (TILE - size.w) / 2,
      y: (ty + 1) * TILE - size.h,
    };
  });
  const pickups: Pickup[] = level.pickups.map(({ ch, tx, ty }) => ({
    h: 12,
    id: nextId++,
    kind: PICKUP_KINDS[ch],
    taken: false,
    w: 10,
    x: tx * TILE + 3,
    y: ty * TILE + 2,
  }));
  const state: GameState = {
    biome: def.biome,
    camera: { x: 0, y: 0 },
    checkpoint: { ...start },
    checkpointsReached: new Set(),
    enemies,
    events: [],
    frame: 0,
    goal: {
      h: TILE * 2,
      w: TILE - 4,
      x: level.goal.tx * TILE + 2,
      y: (level.goal.ty - 1) * TILE,
    },
    hearts: options.maxHearts,
    level,
    maxHearts: options.maxHearts,
    options,
    pickups,
    player: {
      attack: 0,
      attackSerial: 0,
      coyote: 0,
      facing: 1,
      grounded: false,
      h: PLAYER_HEIGHT,
      invuln: 0,
      jumpBuffer: 0,
      stun: 0,
      vx: 0,
      vy: 0,
      w: PLAYER_WIDTH,
      x: start.x,
      y: start.y,
    },
    runes: 0,
    runesTotal: pickups.filter((p) => p.kind === "rune").length,
    shake: 0,
    shards: 0,
    status: "playing",
    tiles: level.tiles.map((row) => row.split("")),
    time: 0,
  };
  snapCamera(state);
  return state;
}

// --- Tiles ------------------------------------------------------------------

const SOLID_TILES = new Set(["#", "C", "H"]);
const ONE_WAY_TILES = new Set(["="]);

export function tileAt(state: GameState, tx: number, ty: number): string {
  if (tx < 0 || tx >= state.level.width) {
    return "#";
  }
  if (ty < 0 || ty >= state.level.height) {
    return ".";
  }
  return state.tiles[ty][tx];
}

export const isSolidTile = (ch: string) => SOLID_TILES.has(ch);
export const isOneWayTile = (ch: string) => ONE_WAY_TILES.has(ch);

interface MoveResult {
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
function moveBody(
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

/** True when the box stands on something (solid or a one-way top). */
function standingOn(state: GameState, body: Box): boolean {
  const feet = body.y + body.h;
  if (Math.abs(feet - Math.round(feet / TILE) * TILE) > EPSILON) {
    return false;
  }
  const row = Math.round(feet / TILE);
  const left = Math.floor(body.x / TILE);
  const right = Math.floor((body.x + body.w - EPSILON) / TILE);
  for (let col = left; col <= right; col++) {
    const ch = tileAt(state, col, row);
    if (isSolidTile(ch) || isOneWayTile(ch)) {
      return true;
    }
  }
  return false;
}

function boxTiles(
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

// --- Helpers ----------------------------------------------------------------

const emit = (state: GameState, type: GameEventType, x: number, y: number) => {
  state.events.push({ type, x, y });
};

const approach = (value: number, target: number, delta: number) =>
  value < target
    ? Math.min(value + delta, target)
    : Math.max(value - delta, target);

const centerX = (b: Box) => b.x + b.w / 2;
const centerY = (b: Box) => b.y + b.h / 2;

export function attackHitbox(player: Player): Box | null {
  const elapsed = ATTACK_FRAMES - player.attack;
  const active =
    player.attack > 0 &&
    elapsed >= ATTACK_WINDUP &&
    elapsed < ATTACK_WINDUP + ATTACK_ACTIVE;
  if (!active) {
    return null;
  }
  return {
    h: 20,
    w: 22,
    x: player.facing > 0 ? player.x + player.w - 2 : player.x - 20,
    y: player.y - 4,
  };
}

function hurtPlayer(state: GameState, sourceX: number): void {
  const p = state.player;
  if (p.invuln > 0 || state.status !== "playing") {
    return;
  }
  state.hearts -= 1;
  state.shake = 8;
  emit(state, "hurt", centerX(p), centerY(p));
  if (state.hearts <= 0) {
    state.hearts = 0;
    state.status = "gameover";
    emit(state, "gameover", centerX(p), centerY(p));
    return;
  }
  p.invuln = HURT_INVULN_FRAMES;
  p.stun = HURT_STUN_FRAMES;
  p.attack = 0;
  p.vx = (centerX(p) < sourceX ? -1 : 1) * 120;
  p.vy = -180;
  p.grounded = false;
}

/** A pit: lose a heart (unless the assist is on), back to the checkpoint. */
function fallOut(state: GameState): void {
  const p = state.player;
  if (!state.options.safePits) {
    state.hearts -= 1;
    emit(state, "hurt", centerX(p), centerY(p));
    if (state.hearts <= 0) {
      state.hearts = 0;
      state.status = "gameover";
      emit(state, "gameover", centerX(p), centerY(p));
      return;
    }
  }
  p.x = state.checkpoint.x;
  p.y = state.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.attack = 0;
  p.stun = 0;
  p.invuln = HURT_INVULN_FRAMES;
  emit(state, "respawn", centerX(p), centerY(p));
  snapCamera(state);
}

// --- Player -----------------------------------------------------------------

function inputDirection(input: GameInput): number {
  return (input.right ? 1 : 0) - (input.left ? 1 : 0);
}

function runPlayer(p: Player, dir: number, controllable: boolean): void {
  if (controllable) {
    let accel = AIR_ACCEL;
    if (p.grounded) {
      accel = dir === 0 ? GROUND_DECEL : GROUND_ACCEL;
    }
    p.vx = approach(p.vx, dir * RUN_SPEED, accel * STEP);
  }
  if (dir !== 0 && p.attack === 0) {
    p.facing = dir > 0 ? 1 : -1;
  }
  p.vy = Math.min(p.vy + GRAVITY * STEP, MAX_FALL);
}

function jumpPlayer(
  state: GameState,
  input: GameInput,
  controllable: boolean
): void {
  const p = state.player;
  if (controllable && input.jumpPressed) {
    p.jumpBuffer = JUMP_BUFFER_FRAMES;
  } else if (p.jumpBuffer > 0) {
    p.jumpBuffer -= 1;
  }
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
    p.vy = -JUMP_VELOCITY;
    p.jumpBuffer = 0;
    p.coyote = 0;
    p.grounded = false;
    emit(state, "jump", centerX(p), p.y + p.h);
  }
  if (!input.jumpHeld && p.vy < -JUMP_CUT_VELOCITY) {
    p.vy = -JUMP_CUT_VELOCITY;
  }
}

function swingPlayer(
  state: GameState,
  input: GameInput,
  controllable: boolean
): void {
  const p = state.player;
  if (controllable && input.attackPressed && p.attack === 0) {
    p.attack = ATTACK_FRAMES;
    p.attackSerial += 1;
    emit(state, "swing", centerX(p), centerY(p));
  } else if (p.attack > 0) {
    p.attack -= 1;
  }
}

function movePlayer(state: GameState): void {
  const p = state.player;
  const wasGrounded = p.grounded;
  const move = moveBody(state, p, p.vx * STEP, p.vy * STEP);
  if (move.hitWall) {
    p.vx = 0;
  }
  if (move.hitCeiling || move.landed) {
    p.vy = 0;
  }
  p.grounded = move.landed || (p.vy >= 0 && standingOn(state, p));
  if (p.grounded) {
    p.coyote = COYOTE_FRAMES;
    if (!wasGrounded) {
      emit(state, "land", centerX(p), p.y + p.h);
    }
  } else if (p.coyote > 0) {
    p.coyote -= 1;
  }
  // Never leave the level sideways.
  p.x = Math.max(0, Math.min(p.x, state.level.width * TILE - p.w));
}

function updatePlayer(state: GameState, input: GameInput): void {
  const p = state.player;
  const controllable = p.stun === 0;
  const dir = controllable ? inputDirection(input) : 0;
  p.stun = Math.max(0, p.stun - 1);
  p.invuln = Math.max(0, p.invuln - 1);
  runPlayer(p, dir, controllable);
  jumpPlayer(state, input, controllable);
  swingPlayer(state, input, controllable);
  movePlayer(state);
}

function chopTiles(state: GameState, hitbox: Box): void {
  boxTiles(hitbox, (tx, ty) => {
    const ch = tileAt(state, tx, ty);
    if (ch === "C" || ch === "H") {
      state.tiles[ty][tx] = ".";
      emit(state, "crate", tx * TILE + 8, ty * TILE + 8);
      state.pickups.push({
        h: 12,
        id: 10_000 + ty * state.level.width + tx,
        kind: ch === "H" ? "meat" : "shard",
        taken: false,
        w: 10,
        x: tx * TILE + 3,
        y: ty * TILE + 2,
      });
    }
    return false;
  });
}

function playerHazards(state: GameState): void {
  const p = state.player;
  if (p.y > state.level.height * TILE + PIT_MARGIN) {
    fallOut(state);
    return;
  }
  let thorn: Box | null = null;
  boxTiles(p, (tx, ty) => {
    if (tileAt(state, tx, ty) === "^") {
      const spikes = { h: 8, w: 12, x: tx * TILE + 2, y: ty * TILE + 8 };
      if (overlaps(p, spikes)) {
        thorn = spikes;
        return true;
      }
    }
    return false;
  });
  if (thorn && p.invuln === 0) {
    hurtPlayer(state, centerX(thorn));
    p.vy = -240;
  }
}

// --- Enemies ----------------------------------------------------------------

function updateWalker(state: GameState, e: Enemy): void {
  if (e.knock > 0) {
    e.knock -= 1;
  } else {
    e.vx = e.dir * ENEMY_SPEED[e.kind];
  }
  e.vy = Math.min(e.vy + GRAVITY * STEP, MAX_FALL);
  const move = moveBody(state, e, e.vx * STEP, e.vy * STEP);
  if (move.landed) {
    e.vy = 0;
  }
  if (e.knock > 0) {
    return;
  }
  if (move.hitWall) {
    e.dir = e.dir > 0 ? -1 : 1;
    return;
  }
  // Turn at ledges, so walkers stay on their patch of ground.
  if (move.landed || standingOn(state, e)) {
    const aheadX = e.dir > 0 ? e.x + e.w + 1 : e.x - 1;
    const below = Math.floor((e.y + e.h + 1) / TILE);
    const ch = tileAt(state, Math.floor(aheadX / TILE), below);
    if (!(isSolidTile(ch) || isOneWayTile(ch))) {
      e.dir = e.dir > 0 ? -1 : 1;
    }
  }
}

/** One axe hit on an enemy. Returns true when the hit landed. */
function chopEnemy(state: GameState, e: Enemy, hitbox: Box | null): boolean {
  const p = state.player;
  if (!hitbox || e.lastHitSerial === p.attackSerial || !overlaps(hitbox, e)) {
    return false;
  }
  e.lastHitSerial = p.attackSerial;
  e.hp -= 1;
  e.flash = 8;
  e.knock = 10;
  e.vx = p.facing * 90;
  if (e.hp > 0) {
    emit(state, "hit", centerX(e), centerY(e));
    return true;
  }
  e.alive = false;
  emit(state, "kill", centerX(e), centerY(e));
  state.pickups.push({
    h: 12,
    id: 20_000 + e.id,
    kind: "shard",
    taken: false,
    w: 10,
    x: e.x + e.w / 2 - 5,
    y: e.y,
  });
  return true;
}

function updateEnemies(state: GameState): void {
  const p = state.player;
  const hitbox = attackHitbox(p);
  for (const e of state.enemies) {
    if (!e.alive) {
      continue;
    }
    e.t += 1;
    e.flash = Math.max(0, e.flash - 1);
    updateWalker(state, e);
    if (e.y > state.level.height * TILE + PIT_MARGIN) {
      e.alive = false;
      continue;
    }
    if (!chopEnemy(state, e, hitbox) && overlaps(p, e)) {
      hurtPlayer(state, centerX(e));
    }
  }
}

// --- Pickups and markers ----------------------------------------------------

function collect(state: GameState): void {
  const p = state.player;
  for (const item of state.pickups) {
    if (item.taken || !overlaps(p, item)) {
      continue;
    }
    item.taken = true;
    if (item.kind === "shard") {
      state.shards += 1;
      if (
        state.shards % SHARDS_PER_HEART === 0 &&
        state.hearts < state.maxHearts
      ) {
        state.hearts += 1;
      }
      emit(state, "shard", centerX(item), centerY(item));
    } else if (item.kind === "meat") {
      state.hearts = Math.min(state.maxHearts, state.hearts + 1);
      emit(state, "meat", centerX(item), centerY(item));
    } else {
      state.runes += 1;
      emit(state, "rune", centerX(item), centerY(item));
    }
  }

  state.level.checkpoints.forEach((cp, index) => {
    if (state.checkpointsReached.has(index)) {
      return;
    }
    const box = { h: TILE, w: TILE, x: cp.tx * TILE, y: cp.ty * TILE };
    if (overlaps(p, box)) {
      state.checkpointsReached.add(index);
      state.checkpoint = spawnPoint(cp.tx, cp.ty);
      emit(state, "checkpoint", box.x + 8, box.y);
    }
  });

  if (overlaps(p, state.goal)) {
    state.status = "won";
    emit(state, "won", centerX(state.goal), state.goal.y);
  }
}

// --- Camera -----------------------------------------------------------------

function cameraTarget(state: GameState) {
  const p = state.player;
  const maxX = Math.max(0, state.level.width * TILE - VIEW_WIDTH);
  const maxY = Math.max(0, state.level.height * TILE - VIEW_HEIGHT);
  const x = centerX(p) - VIEW_WIDTH / 2 + p.facing * 24;
  const y = p.y - VIEW_HEIGHT * 0.55;
  return {
    x: Math.max(0, Math.min(x, maxX)),
    y: Math.max(0, Math.min(y, maxY)),
  };
}

export function snapCamera(state: GameState): void {
  const target = cameraTarget(state);
  state.camera.x = target.x;
  state.camera.y = target.y;
}

function updateCamera(state: GameState): void {
  const target = cameraTarget(state);
  state.camera.x += (target.x - state.camera.x) * 0.12;
  state.camera.y += (target.y - state.camera.y) * 0.1;
}

// --- Step -------------------------------------------------------------------

/** Advances the game by one fixed STEP. Events land in `state.events`. */
export function stepGame(state: GameState, input: GameInput): void {
  if (state.status !== "playing") {
    return;
  }
  state.frame += 1;
  state.time += STEP;
  if (state.shake > 0) {
    state.shake -= 1;
  }
  updatePlayer(state, input);
  const hitbox = attackHitbox(state.player);
  if (hitbox) {
    chopTiles(state, hitbox);
  }
  updateEnemies(state);
  if (state.status === "playing") {
    playerHazards(state);
  }
  if (state.status === "playing") {
    collect(state);
  }
  updateCamera(state);
}

/** Game Over's Retry: full hearts, back at the last checkpoint. */
export function retryFromCheckpoint(state: GameState): void {
  const p = state.player;
  state.hearts = state.maxHearts;
  state.status = "playing";
  state.shake = 0;
  p.x = state.checkpoint.x;
  p.y = state.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.attack = 0;
  p.stun = 0;
  p.invuln = HURT_INVULN_FRAMES;
  snapCamera(state);
}

/** How far through the level the orc is, 0..1. */
export function levelProgress(state: GameState): number {
  const start = state.level.start.tx * TILE;
  const span = Math.max(1, state.goal.x - start);
  return Math.max(0, Math.min(1, (state.player.x - start) / span));
}

/**
 * Runs as many fixed steps as `seconds` of banked time allow and returns the
 * time left over. One-shot presses are cleared after the first step.
 */
export function advanceGame(
  state: GameState,
  input: GameInput,
  seconds: number
): number {
  let left = seconds;
  while (left >= STEP && state.status === "playing") {
    stepGame(state, input);
    consumePresses(input);
    left -= STEP;
  }
  return state.status === "playing" ? left : 0;
}
