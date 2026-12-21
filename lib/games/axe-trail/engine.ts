// Axe Trail engine: the player, the rules and one fixed step, no DOM.
//
// `stepGame(state, input)` advances exactly one STEP (1/60 s). The page's
// loop feeds it from requestAnimationFrame with an accumulator, and tests
// drive it directly with scripted input, so every run is repeatable.

import {
  createEnemy,
  ENEMY_CHARS,
  enemyChoppable,
  enemyDrowns,
  enemyHarms,
  moveEnemy,
  wardenHit,
} from "@/lib/games/axe-trail/enemies";
import {
  hasDash,
  type LevelDef,
  type ParsedLevel,
  parseLevel,
  TILE,
} from "@/lib/games/axe-trail/levels";
import {
  AIR_ACCEL,
  ATTACK_ACTIVE,
  ATTACK_FRAMES,
  ATTACK_WINDUP,
  approach,
  type Box,
  boxTiles,
  breakWall,
  COYOTE_FRAMES,
  centerX,
  centerY,
  DASH_COOLDOWN_FRAMES,
  DASH_FRAMES,
  DASH_SPEED,
  DEFAULT_OPTIONS,
  type Enemy,
  emit,
  type GameInput,
  type GameOptions,
  type GameState,
  GRAVITY,
  GROUND_ACCEL,
  GROUND_DECEL,
  HURT_INVULN_FRAMES,
  HURT_STUN_FRAMES,
  inLiquid,
  JUMP_BUFFER_FRAMES,
  JUMP_CUT_VELOCITY,
  JUMP_VELOCITY,
  MAX_FALL,
  moveBody,
  overlaps,
  PIT_MARGIN,
  type Pickup,
  type PickupKind,
  PLAYER_HEIGHT,
  PLAYER_WIDTH,
  type Player,
  RUN_SPEED,
  SHARDS_PER_HEART,
  STEP,
  standingOn,
  tileAt,
  touchFragile,
  updateFragile,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "@/lib/games/axe-trail/world";

const PICKUP_KINDS: Record<string, PickupKind> = {
  M: "meat",
  o: "shard",
  R: "rune",
};

function spawnPoint(tx: number, ty: number) {
  return {
    x: tx * TILE + (TILE - PLAYER_WIDTH) / 2,
    y: (ty + 1) * TILE - PLAYER_HEIGHT,
  };
}

function createPlayer(x: number, y: number): Player {
  return {
    attack: 0,
    attackSerial: 0,
    coyote: 0,
    dash: 0,
    dashCooldown: 0,
    dashUsed: false,
    facing: 1,
    grounded: false,
    h: PLAYER_HEIGHT,
    invuln: 0,
    jumpBuffer: 0,
    stun: 0,
    vx: 0,
    vy: 0,
    w: PLAYER_WIDTH,
    x,
    y,
  };
}

/** Every enemy the level places, fresh. Ids run from 1 in level order. */
function spawnEnemies(level: ParsedLevel): Enemy[] {
  return level.entities.map(({ ch, tx, ty }, i) =>
    createEnemy(i + 1, ENEMY_CHARS[ch], tx, ty)
  );
}

export function createGame(
  def: LevelDef,
  options: GameOptions = DEFAULT_OPTIONS
): GameState {
  const level = parseLevel(def);
  const start = spawnPoint(level.start.tx, level.start.ty);
  const enemies = spawnEnemies(level);
  let nextId = enemies.length + 1;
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
    canDash: hasDash(def.biome),
    checkpoint: { ...start },
    checkpointsReached: new Set(),
    enemies,
    events: [],
    fragile: new Map(),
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
    player: createPlayer(start.x, start.y),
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

// --- Hitboxes ---------------------------------------------------------------

/** The axe's reach while a swing is in its active frames. */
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

/** The axe out front during a chop-dash. */
export function dashHitbox(player: Player): Box | null {
  if (player.dash === 0) {
    return null;
  }
  return {
    h: 18,
    w: 16,
    x: player.facing > 0 ? player.x + player.w - 2 : player.x - 14,
    y: player.y - 2,
  };
}

export const playerHitbox = (player: Player) =>
  attackHitbox(player) ?? dashHitbox(player);

// --- Damage -----------------------------------------------------------------

function loseHeart(state: GameState): boolean {
  const p = state.player;
  state.hearts -= 1;
  emit(state, "hurt", centerX(p), centerY(p));
  if (state.hearts > 0) {
    return false;
  }
  state.hearts = 0;
  state.status = "gameover";
  emit(state, "gameover", centerX(p), centerY(p));
  return true;
}

function hurtPlayer(state: GameState, sourceX: number): void {
  const p = state.player;
  if (p.invuln > 0 || p.dash > 0 || state.status !== "playing") {
    return;
  }
  state.shake = 8;
  if (loseHeart(state)) {
    return;
  }
  p.invuln = HURT_INVULN_FRAMES;
  p.stun = HURT_STUN_FRAMES;
  p.attack = 0;
  p.vx = (centerX(p) < sourceX ? -1 : 1) * 120;
  p.vy = -180;
  p.grounded = false;
}

function placeAtCheckpoint(state: GameState): void {
  const p = state.player;
  p.x = state.checkpoint.x;
  p.y = state.checkpoint.y;
  p.vx = 0;
  p.vy = 0;
  p.attack = 0;
  p.dash = 0;
  p.dashCooldown = 0;
  p.dashUsed = false;
  p.coyote = 0;
  p.jumpBuffer = 0;
  p.grounded = false;
  p.stun = 0;
  p.invuln = HURT_INVULN_FRAMES;
  snapCamera(state);
}

/** A pit or bog: lose a heart (unless the assist is on), back to the checkpoint. */
function fallOut(state: GameState): void {
  if (!state.options.safePits && loseHeart(state)) {
    return;
  }
  placeAtCheckpoint(state);
  const p = state.player;
  emit(state, "respawn", centerX(p), centerY(p));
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

function startDash(state: GameState, input: GameInput, dir: number): void {
  const p = state.player;
  const ready =
    state.canDash &&
    input.dashPressed &&
    p.dash === 0 &&
    p.dashCooldown === 0 &&
    !p.dashUsed &&
    p.attack === 0;
  if (!ready) {
    return;
  }
  if (dir !== 0) {
    p.facing = dir > 0 ? 1 : -1;
  }
  p.dash = DASH_FRAMES;
  p.dashUsed = !p.grounded;
  p.attackSerial += 1;
  emit(state, "dash", centerX(p), centerY(p));
}

/** During a chop-dash the orc flies level, axe first, through walls. */
function dashPlayer(state: GameState): void {
  const p = state.player;
  p.vx = p.facing * DASH_SPEED;
  p.vy = 0;
  const reach = dashHitbox(p);
  if (reach) {
    breakTiles(state, reach, true);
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
    p.dashUsed = false;
    touchFragile(state, p);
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
  p.dashCooldown = Math.max(0, p.dashCooldown - 1);
  if (controllable) {
    startDash(state, input, dir);
  }
  if (p.dash > 0) {
    dashPlayer(state);
  } else {
    runPlayer(p, dir, controllable);
    jumpPlayer(state, input, controllable);
    swingPlayer(state, input, controllable);
  }
  movePlayer(state);
}

/** Crates break to the axe and the dash; cracked walls only to the dash. */
function breakTiles(state: GameState, hitbox: Box, dashing: boolean): void {
  boxTiles(hitbox, (tx, ty) => {
    const ch = tileAt(state, tx, ty);
    if (ch === "x" && dashing) {
      breakWall(state, tx, ty);
    } else if (ch === "C" || ch === "H") {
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

function touchingThorns(state: GameState): Box | null {
  const p = state.player;
  let thorn: Box | null = null;
  boxTiles(p, (tx, ty) => {
    if (tileAt(state, tx, ty) !== "^") {
      return false;
    }
    const spikes = { h: 8, w: 12, x: tx * TILE + 2, y: ty * TILE + 8 };
    if (overlaps(p, spikes)) {
      thorn = spikes;
      return true;
    }
    return false;
  });
  return thorn;
}

function playerHazards(state: GameState): void {
  const p = state.player;
  const fellOut = p.y > state.level.height * TILE + PIT_MARGIN;
  if (fellOut || inLiquid(state, p)) {
    if (!fellOut) {
      emit(state, "splash", centerX(p), p.y + p.h);
    }
    fallOut(state);
    return;
  }
  const thorn = touchingThorns(state);
  if (thorn && p.invuln === 0 && p.dash === 0) {
    hurtPlayer(state, centerX(thorn));
    p.vy = -240;
  }
}

// --- Enemies ----------------------------------------------------------------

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
    if (e.kind === "warden") {
      wardenHit(e);
    }
    emit(state, "hit", centerX(e), centerY(e));
    return true;
  }
  e.alive = false;
  emit(
    state,
    e.kind === "warden" ? "bossdown" : "kill",
    centerX(e),
    centerY(e)
  );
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
  const hitbox = playerHitbox(p);
  for (const e of state.enemies) {
    if (!e.alive) {
      continue;
    }
    e.t += 1;
    e.flash = Math.max(0, e.flash - 1);
    moveEnemy(state, e);
    const lost = e.y > state.level.height * TILE + PIT_MARGIN;
    if (lost || (enemyDrowns(e) && inLiquid(state, e))) {
      e.alive = false;
      continue;
    }
    const chopped = enemyChoppable(e) && chopEnemy(state, e, hitbox);
    if (!chopped && enemyHarms(e) && overlaps(p, e)) {
      hurtPlayer(state, centerX(e));
    }
  }
  // Spent shockwaves are dropped; everything else stays for the kill count.
  if (state.enemies.some((e) => e.kind === "wave" && !e.alive)) {
    state.enemies = state.enemies.filter((e) => e.alive || e.kind !== "wave");
  }
}

// --- Pickups and markers ----------------------------------------------------

function takePickup(state: GameState, item: Pickup): void {
  item.taken = true;
  if (item.kind === "shard") {
    state.shards += 1;
    const heal = state.shards % SHARDS_PER_HEART === 0;
    if (heal && state.hearts < state.maxHearts) {
      state.hearts += 1;
    }
  } else if (item.kind === "meat") {
    state.hearts = Math.min(state.maxHearts, state.hearts + 1);
  } else {
    state.runes += 1;
  }
  emit(state, item.kind, centerX(item), centerY(item));
}

function collect(state: GameState): void {
  const p = state.player;
  for (const item of state.pickups) {
    if (!item.taken && overlaps(p, item)) {
      takePickup(state, item);
    }
  }
  state.level.checkpoints.forEach((cp, index) => {
    const box = { h: TILE, w: TILE, x: cp.tx * TILE, y: cp.ty * TILE };
    if (!state.checkpointsReached.has(index) && overlaps(p, box)) {
      state.checkpointsReached.add(index);
      state.checkpoint = spawnPoint(cp.tx, cp.ty);
      emit(state, "checkpoint", box.x + 8, box.y);
    }
  });
  if (overlaps(p, state.goal) && !bossAlive(state)) {
    state.status = "won";
    emit(state, "won", centerX(state.goal), state.goal.y);
  }
}

/** The level's boss, if it has one, alive or not. */
export const bossOf = (state: GameState) =>
  state.enemies.find((e) => e.kind === "warden");

/** True while a boss stands between the orc and the totem. */
export const bossAlive = (state: GameState) => bossOf(state)?.alive === true;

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
  state.shake = Math.max(0, state.shake - 1);
  updateFragile(state);
  updatePlayer(state, input);
  const swing = attackHitbox(state.player);
  if (swing) {
    breakTiles(state, swing, false);
  }
  updateEnemies(state);
  if (state.status === "playing") {
    playerHazards(state);
  }
  if (state.status === "playing") {
    collect(state);
  }
  endDashFrame(state.player);
  updateCamera(state);
}

/**
 * Counts a chop-dash frame down at the end of the step, so the dash still
 * protects the orc from enemies and thorns on its last frame.
 */
function endDashFrame(p: Player): void {
  if (p.dash === 0) {
    return;
  }
  p.dash -= 1;
  if (p.dash === 0) {
    p.vx = p.facing * RUN_SPEED;
    p.dashCooldown = DASH_COOLDOWN_FRAMES;
  }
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
    input.attackPressed = false;
    input.dashPressed = false;
    input.jumpPressed = false;
    left -= STEP;
  }
  return state.status === "playing" ? left : 0;
}

/** Game Over's Retry: full hearts, back at the last checkpoint. */
/**
 * Game over, then Retry: full hearts at the last checkpoint, every enemy
 * (the boss too) back where it started, and sunk or crumbled tiles back.
 */
export function retryFromCheckpoint(state: GameState): void {
  state.hearts = state.maxHearts;
  state.status = "playing";
  state.shake = 0;
  state.enemies = spawnEnemies(state.level);
  for (const [key, tile] of state.fragile) {
    const tx = key % state.level.width;
    const ty = Math.floor(key / state.level.width);
    state.tiles[ty][tx] = tile.ch;
  }
  state.fragile.clear();
  placeAtCheckpoint(state);
}

/** How far through the level the orc is, 0..1. */
export function levelProgress(state: GameState): number {
  const start = state.level.start.tx * TILE;
  const span = Math.max(1, state.goal.x - start);
  return Math.max(0, Math.min(1, (state.player.x - start) / span));
}
