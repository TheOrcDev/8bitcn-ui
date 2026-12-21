// Axe Trail renderer: draws a GameState onto a 320 x 180 canvas.
//
// Sprites and tiles are drawn once into small canvases at load (`createArt`),
// then each frame is a few hundred drawImage calls. The canvas is scaled up
// by CSS with `image-rendering: pixelated`, so every pixel stays crisp.

import {
  ROCK_GONE,
  ROCK_WARN,
  WARDEN_STUNNED,
  WARDEN_WINDUP,
} from "@/lib/games/axe-trail/enemies";
import { attackHitbox } from "@/lib/games/axe-trail/engine";
import { type BiomeId, TILE } from "@/lib/games/axe-trail/levels";
import {
  BAT_DOWN,
  BAT_UP,
  BIOME_PALETTES,
  type BiomePalette,
  FROG,
  FROG_JUMP,
  MEAT,
  ORC,
  type OrcFrame,
  ROCK,
  RUNE,
  SHARD,
  type Sprite,
  STUMPLING,
  STUMPLING_STEP,
  THORNBACK,
  WARDEN,
  WARDEN_OPEN,
} from "@/lib/games/axe-trail/sprites";
import {
  type Enemy,
  type GameState,
  VIEW_HEIGHT,
  VIEW_WIDTH,
} from "@/lib/games/axe-trail/world";

type Canvas = HTMLCanvasElement;
type Ctx = CanvasRenderingContext2D;

const OUTLINE = "#121212";

function makeCanvas(w: number, h: number): [Canvas, Ctx] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Axe Trail needs a 2D canvas");
  }
  return [canvas, ctx];
}

const rect = (ctx: Ctx, color: string, x: number, y: number, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

export function drawRows(
  ctx: Ctx,
  sprite: Sprite,
  ox: number,
  oy: number
): void {
  sprite.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = sprite.pal[row[x]];
      if (color) {
        rect(ctx, color, ox + x, oy + y);
      }
    }
  });
}

/** One sprite as a canvas, plus its mirror image. */
interface Baked {
  left: Canvas;
  right: Canvas;
}

function bake(sprite: Sprite): Baked {
  const w = sprite.rows[0]?.length ?? 0;
  const h = sprite.rows.length;
  const [right, rctx] = makeCanvas(w, h);
  drawRows(rctx, sprite, 0, 0);
  const [left, lctx] = makeCanvas(w, h);
  lctx.translate(w, 0);
  lctx.scale(-1, 1);
  lctx.drawImage(right, 0, 0);
  return { left, right };
}

/** A stable 0..1 value for a pair of numbers, for speckles and variety. */
const hash = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43_758.5453;
  return v - Math.floor(v);
};

function mix(a: string, b: string, t: number): string {
  const parse = (hex: string) =>
    [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const A = parse(a);
  const B = parse(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
}

// --- Tiles ------------------------------------------------------------------

function groundTile(p: BiomePalette, variant: number, top: boolean): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, p.dirt, 0, 0, TILE, TILE);
  for (let i = 0; i < TILE; i += 2) {
    for (let j = 0; j < TILE; j += 2) {
      const v = hash(variant * 31 + i, j);
      if (v > 0.86) {
        rect(ctx, p.dirtDark, i, j, 2, 2);
      } else if (v < 0.06) {
        rect(ctx, p.speck, i, j, 2, 1);
      }
    }
  }
  if (top) {
    rect(ctx, p.top, 0, 0, TILE, 4);
    for (let i = 0; i < TILE; i++) {
      const drip =
        (hash(variant * 17 + i, 99) > 0.5 ? 1 : 0) + (i % 5 === 0 ? 1 : 0);
      rect(ctx, p.top, i, 4, 1, drip);
    }
    rect(ctx, p.topHighlight, 0, 0, TILE, 1);
  }
  return canvas;
}

function plankTile(): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, OUTLINE, 0, 0, TILE, 6);
  rect(ctx, "#b07434", 0, 1, TILE, 4);
  rect(ctx, "#d89a52", 0, 1, TILE, 1);
  rect(ctx, OUTLINE, 3, 2);
  rect(ctx, OUTLINE, 12, 2);
  rect(ctx, "#6b3a10", 7, 1, 1, 4);
  return canvas;
}

function thornTile(p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  for (let s = 0; s < 4; s++) {
    const sx = s * 4;
    for (let k = 0; k < 8; k++) {
      const half = Math.floor(k / 4);
      rect(
        ctx,
        k === 0 ? OUTLINE : "#e8e2cc",
        sx + 2 - half,
        8 + k,
        1 + half * 2,
        1
      );
    }
    rect(ctx, OUTLINE, sx, 15, 4, 1);
  }
  rect(ctx, p.mid, 0, 14, TILE, 2);
  return canvas;
}

function crateTile(meat: boolean): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, OUTLINE, 0, 0, TILE, TILE);
  rect(ctx, "#b07434", 1, 1, 14, 14);
  rect(ctx, "#6b3a10", 2, 2, 12, 12);
  rect(ctx, meat ? "#d8a070" : "#c8884a", 3, 3, 10, 10);
  for (let i = 0; i < 10; i++) {
    rect(ctx, "#6b3a10", 3 + i, 3 + i);
    rect(ctx, "#6b3a10", 12 - i, 3 + i);
  }
  if (meat) {
    rect(ctx, "#d0301e", 6, 6, 4, 4);
  }
  return canvas;
}

function checkpointTile(lit: boolean): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, OUTLINE, 6, 2, 4, 14);
  rect(ctx, "#8a4a1c", 7, 3, 2, 13);
  rect(ctx, OUTLINE, 9, 2, 7, 7);
  rect(ctx, lit ? "#d0301e" : "#7a6a5a", 9, 3, 6, 5);
  if (lit) {
    rect(ctx, "#ffb02e", 11, 4, 2, 3);
  }
  return canvas;
}

function totemSprite(lit: boolean): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE * 2 + 4);
  const top = 4;
  rect(ctx, OUTLINE, 2, top + 6, 12, 26);
  rect(ctx, "#8a4a1c", 3, top + 7, 10, 25);
  rect(ctx, OUTLINE, 5, top + 11, 2, 2);
  rect(ctx, OUTLINE, 9, top + 11, 2, 2);
  rect(ctx, "#f3ecd2", 5, top + 16, 6, 2);
  rect(ctx, "#6b3a10", 3, top + 21, 10, 2);
  rect(ctx, OUTLINE, 6, top + 25, 4, 3);
  if (lit) {
    rect(ctx, "#e8701e", 4, top + 1, 8, 5);
    rect(ctx, "#ffb02e", 6, top - 2, 4, 6);
    rect(ctx, "#fff1a0", 7, top + 1, 2, 3);
  } else {
    rect(ctx, "#5a5050", 4, top + 3, 8, 3);
  }
  return canvas;
}

function logTile(): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, OUTLINE, 0, 0, TILE, 7);
  rect(ctx, "#8a5a2b", 0, 1, TILE, 5);
  rect(ctx, "#b07a44", 0, 1, TILE, 1);
  rect(ctx, "#5e3b1a", 3, 3, 4, 1);
  rect(ctx, "#5e3b1a", 10, 4, 3, 1);
  rect(ctx, "#c8945a", 13, 2, 2, 2);
  return canvas;
}

/** The surface sits a few pixels below the bank, so pools read as sunken. */
const LIQUID_DROP = 4;

function liquidTile(p: BiomePalette, phase: number, surface: boolean): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  const [deep, band, light] = p.liquid;
  const top = surface ? LIQUID_DROP : 0;
  rect(ctx, deep, 0, top, TILE, TILE - top);
  if (surface) {
    rect(ctx, band, 0, top, TILE, 3);
    for (let i = 0; i < TILE; i += 8) {
      const x = (i + phase * 4) % TILE;
      rect(ctx, light, x, top, 4, 1);
      rect(ctx, band, (x + 4) % TILE, top - 1, 3, 1);
    }
  }
  for (let k = 0; k < 3; k++) {
    const x = Math.floor(hash(k, phase) * 13);
    rect(ctx, band, x, top + 6 + k * 3, 3, 1);
  }
  return canvas;
}

/** A ledge of loose stone that crumbles soon after it is stood on. */
function crumbleTile(p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, OUTLINE, 0, 0, TILE, 10);
  rect(ctx, p.dirt, 1, 1, 14, 8);
  rect(ctx, p.topHighlight, 1, 1, 14, 1);
  rect(ctx, p.dirtDark, 1, 6, 14, 3);
  rect(ctx, OUTLINE, 5, 1, 1, 4);
  rect(ctx, OUTLINE, 6, 5, 1, 2);
  rect(ctx, OUTLINE, 11, 3, 1, 5);
  for (let i = 0; i < 4; i++) {
    rect(ctx, OUTLINE, 2 + i * 4, 10, 2, 1 + (i % 2) * 2);
  }
  return canvas;
}

function crackedTile(p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(TILE, TILE);
  rect(ctx, p.dirtDark, 0, 0, TILE, TILE);
  rect(ctx, p.dirt, 1, 1, 6, 6);
  rect(ctx, p.dirt, 9, 1, 6, 6);
  rect(ctx, p.dirt, 1, 9, 6, 6);
  rect(ctx, p.dirt, 9, 9, 6, 6);
  rect(ctx, OUTLINE, 7, 1, 1, 4);
  rect(ctx, OUTLINE, 8, 5, 1, 3);
  rect(ctx, OUTLINE, 6, 8, 1, 4);
  rect(ctx, OUTLINE, 7, 12, 1, 3);
  rect(ctx, OUTLINE, 9, 6, 3, 1);
  return canvas;
}

// --- Backgrounds ------------------------------------------------------------

const BG_WIDTH = VIEW_WIDTH * 2;

const FAR_BASE = 118;

function forestFar(ctx: Ctx, p: BiomePalette): void {
  for (let x = 0; x < BG_WIDTH; x += 10) {
    const height = 18 + Math.floor(hash(x, 7) * 16);
    for (let k = 0; k < height; k++) {
      const half = 1 + Math.floor(k * 0.32);
      const y = FAR_BASE - height + k;
      rect(ctx, p.far, x - half, y, half * 2, 1);
      rect(ctx, p.far, x - half + BG_WIDTH, y, half * 2, 1);
    }
  }
  rect(ctx, p.far, 0, FAR_BASE, BG_WIDTH, VIEW_HEIGHT - FAR_BASE);
}

function bogFar(ctx: Ctx, p: BiomePalette): void {
  for (let x = 0; x < BG_WIDTH; x++) {
    const y = FAR_BASE + Math.round(Math.sin((x / BG_WIDTH) * Math.PI * 8) * 4);
    rect(ctx, p.far, x, y, 1, VIEW_HEIGHT - y);
  }
  for (let x = 8; x < BG_WIDTH; x += 46) {
    rect(ctx, p.mid, x, FAR_BASE - 26, 2, 28);
    rect(ctx, p.mid, x - 6, FAR_BASE - 18, 6, 1);
    rect(ctx, p.mid, x + 2, FAR_BASE - 12, 7, 1);
  }
}

function ashFar(ctx: Ctx, p: BiomePalette): void {
  for (let x = 0; x < BG_WIDTH; x++) {
    const t = (x / BG_WIDTH) * Math.PI * 10;
    const peak = Math.abs(Math.sin(t)) * 22 + Math.abs(Math.sin(t * 2.7)) * 8;
    const y = FAR_BASE - Math.round(peak);
    rect(ctx, p.far, x, y, 1, VIEW_HEIGHT - y);
  }
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(hash(i, 3) * BG_WIDTH);
    rect(ctx, "#ffb02e", x, Math.floor(hash(i, 5) * FAR_BASE));
  }
}

function forgeFar(ctx: Ctx, p: BiomePalette): void {
  for (let i = 0; i < 9; i++) {
    const cx = Math.floor(hash(i, 11) * (BG_WIDTH - 40));
    const cy = 14 + Math.floor(hash(i, 13) * (FAR_BASE - 40));
    rect(ctx, p.far, cx, cy, 30, 6);
    rect(ctx, p.far, cx + 5, cy - 4, 16, 4);
    rect(ctx, p.far, cx + 9, cy - 7, 8, 3);
  }
}

const FAR_PAINTERS: Record<BiomeId, (ctx: Ctx, p: BiomePalette) => void> = {
  ash: ashFar,
  bog: bogFar,
  forest: forestFar,
  forge: forgeFar,
};

function farLayer(biome: BiomeId, p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(BG_WIDTH, VIEW_HEIGHT);
  FAR_PAINTERS[biome](ctx, p);
  return canvas;
}

function midLayer(p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(BG_WIDTH, VIEW_HEIGHT);
  const base = 136;
  for (let x = 0; x < BG_WIDTH; x++) {
    const t = (x / BG_WIDTH) * Math.PI * 2;
    const y = base + Math.round(Math.sin(t * 3) * 6 + Math.sin(t * 11) * 2);
    rect(ctx, p.mid, x, y, 1, VIEW_HEIGHT - y);
  }
  return canvas;
}

function skyLayer(p: BiomePalette): Canvas {
  const [canvas, ctx] = makeCanvas(1, VIEW_HEIGHT);
  const bands = 8;
  for (let i = 0; i < bands; i++) {
    rect(
      ctx,
      mix(p.sky[0], p.sky[1], i / (bands - 1)),
      0,
      Math.floor((VIEW_HEIGHT * i) / bands),
      1,
      Math.ceil(VIEW_HEIGHT / bands) + 1
    );
  }
  return canvas;
}

// --- Art --------------------------------------------------------------------

export interface Art {
  bat: [Baked, Baked];
  biome: BiomeId;
  checkpoint: { lit: Canvas; unlit: Canvas };
  cracked: Canvas;
  crate: Canvas;
  crateMeat: Canvas;
  crumble: Canvas;
  far: Canvas;
  frog: [Baked, Baked];
  ground: { inner: Canvas[]; top: Canvas[] };
  liquid: { inner: Canvas[]; surface: Canvas[] };
  log: Canvas;
  meat: Baked;
  mid: Canvas;
  orc: Record<OrcFrame, Baked>;
  plank: Canvas;
  rock: Baked;
  rune: Baked;
  shard: Baked;
  sky: Canvas;
  stumpling: [Baked, Baked];
  thornback: Baked;
  thorns: Canvas;
  totem: { lit: Canvas; unlit: Canvas };
  /** Armored, then stunned with the core open. */
  warden: [Baked, Baked];
}

export function createArt(biome: BiomeId): Art {
  const p: BiomePalette = BIOME_PALETTES[biome];
  const variants = [0, 1, 2, 3];
  return {
    bat: [bake(BAT_DOWN), bake(BAT_UP)],
    biome,
    checkpoint: { lit: checkpointTile(true), unlit: checkpointTile(false) },
    crate: crateTile(false),
    crateMeat: crateTile(true),
    cracked: crackedTile(p),
    crumble: crumbleTile(p),
    far: farLayer(biome, p),
    frog: [bake(FROG), bake(FROG_JUMP)],
    liquid: {
      inner: [0, 1].map((phase) => liquidTile(p, phase, false)),
      surface: [0, 1].map((phase) => liquidTile(p, phase, true)),
    },
    log: logTile(),
    ground: {
      inner: variants.map((v) => groundTile(p, v, false)),
      top: variants.map((v) => groundTile(p, v, true)),
    },
    meat: bake(MEAT),
    mid: midLayer(p),
    orc: {
      dash: bake(ORC.dash),
      idle: bake(ORC.idle),
      jump: bake(ORC.jump),
      runA: bake(ORC.runA),
      runB: bake(ORC.runB),
      swing: bake(ORC.swing),
    },
    plank: plankTile(),
    rock: bake(ROCK),
    rune: bake(RUNE),
    shard: bake(SHARD),
    sky: skyLayer(p),
    stumpling: [bake(STUMPLING), bake(STUMPLING_STEP)],
    thornback: bake(THORNBACK),
    thorns: thornTile(p),
    totem: { lit: totemSprite(true), unlit: totemSprite(false) },
    warden: [bake(WARDEN), bake(WARDEN_OPEN)],
  };
}

// --- Frame ------------------------------------------------------------------

export interface RenderOptions {
  /** No shake, no flicker, parallax layers stay put. */
  reduceMotion: boolean;
}

function drawParallax(ctx: Ctx, layer: Canvas, offset: number): void {
  const x = -Math.floor(((offset % BG_WIDTH) + BG_WIDTH) % BG_WIDTH);
  ctx.drawImage(layer, x, 0);
  ctx.drawImage(layer, x + BG_WIDTH, 0);
}

/** The canvas for a tile, or null for air and tiles drawn elsewhere. */
function tileImage(
  state: GameState,
  art: Art,
  ch: string,
  tx: number,
  ty: number,
  phase: number
): Canvas | null {
  // The top row counts as the inside of a ceiling, not a grassy top.
  const above = ty > 0 ? state.tiles[ty - 1][tx] : ch;
  if (ch === "#") {
    const set = above === "#" ? art.ground.inner : art.ground.top;
    return set[Math.floor(hash(tx, ty) * 4)];
  }
  if (ch === "~" || ch === "L") {
    const set = above === ch ? art.liquid.inner : art.liquid.surface;
    return set[(phase + tx) % 2];
  }
  const simple: Record<string, Canvas> = {
    "=": art.plank,
    _: art.log,
    C: art.crate,
    H: art.crateMeat,
    "^": art.thorns,
    x: art.cracked,
    m: art.crumble,
  };
  return simple[ch] ?? null;
}

/** How far a stood-on log has sunk, or a crumbling ledge shakes, in pixels. */
function fragileOffset(
  state: GameState,
  ch: string,
  tx: number,
  ty: number,
  calm: boolean
): Point {
  const tile = state.fragile.get(ty * state.level.width + tx);
  if (!tile) {
    return { x: 0, y: 0 };
  }
  if (ch === "_") {
    return { x: 0, y: Math.floor(tile.t / 8) };
  }
  const shake = calm ? 0 : (Math.floor(tile.t / 3) % 2) * 2 - 1;
  return { x: shake, y: Math.floor(tile.t / 12) };
}

function drawTiles(
  ctx: Ctx,
  state: GameState,
  art: Art,
  cam: Point,
  calm: boolean
): void {
  const x0 = Math.max(0, Math.floor(cam.x / TILE));
  const x1 = Math.min(
    state.level.width - 1,
    Math.floor((cam.x + VIEW_WIDTH) / TILE)
  );
  const y0 = Math.max(0, Math.floor(cam.y / TILE));
  const y1 = Math.min(
    state.level.height - 1,
    Math.floor((cam.y + VIEW_HEIGHT) / TILE)
  );
  const phase = calm ? 0 : Math.floor(state.frame / 20);
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const ch = state.tiles[ty][tx];
      const img = tileImage(state, art, ch, tx, ty, phase);
      if (img) {
        const off = fragileOffset(state, ch, tx, ty, calm);
        ctx.drawImage(
          img,
          tx * TILE - cam.x + off.x,
          ty * TILE - cam.y + off.y
        );
      }
    }
  }
  state.level.checkpoints.forEach((cp, index) => {
    const img = state.checkpointsReached.has(index)
      ? art.checkpoint.lit
      : art.checkpoint.unlit;
    ctx.drawImage(img, cp.tx * TILE - cam.x, cp.ty * TILE - cam.y);
  });
}

function orcFrame(state: GameState): OrcFrame {
  const p = state.player;
  if (p.dash > 0) {
    return "dash";
  }
  if (p.attack > 0) {
    return "swing";
  }
  if (!p.grounded) {
    return "jump";
  }
  if (Math.abs(p.vx) > 8) {
    return Math.floor(state.frame / 8) % 2 === 0 ? "runA" : "runB";
  }
  return "idle";
}

function enemySprite(art: Art, e: Enemy, frame: number): Baked | null {
  switch (e.kind) {
    case "stumpling":
      return art.stumpling[Math.floor(frame / 10) % 2];
    case "frog":
      return art.frog[Math.abs(e.vy) > 1 ? 1 : 0];
    case "thornback":
      return art.thornback;
    case "rock":
      return art.rock;
    case "bat":
      return art.bat[e.phase === 0 ? 0 : Math.floor(frame / 6) % 2];
    case "warden":
      return art.warden[e.phase === WARDEN_STUNNED ? 1 : 0];
    default:
      return null;
  }
}

/** A shockwave: a low, flickering lick of forge fire rolling along. */
function drawWave(ctx: Ctx, e: Enemy, cam: Point, frame: number): void {
  const x = Math.round(e.x - cam.x);
  const y = Math.round(e.y - cam.y);
  rect(ctx, OUTLINE, x, y + 2, e.w, e.h - 2);
  rect(ctx, "#e0461a", x + 1, y + 3, e.w - 2, e.h - 4);
  for (let i = 0; i < 3; i++) {
    const tall = (i + Math.floor(frame / 4)) % 2 === 0 ? 4 : 2;
    rect(ctx, "#ffd060", x + 1 + i * 3, y + 5 - tall, 2, tall);
  }
}

/** A gnat swarm: a few dark specks buzzing around its centre. */
function drawGnats(ctx: Ctx, e: Enemy, cam: Point, calm: boolean): void {
  const cx = Math.round(e.x + e.w / 2 - cam.x);
  const cy = Math.round(e.y + e.h / 2 - cam.y);
  for (let i = 0; i < 6; i++) {
    const a = (calm ? 0 : e.t * 0.3) + i * 1.05;
    const r = 3 + (i % 3) * 2;
    const x = cx + Math.round(Math.cos(a) * r);
    const y = cy + Math.round(Math.sin(a * 1.3) * (r - 1));
    rect(ctx, OUTLINE, x, y, 2, 2);
    rect(ctx, "#d8e8c0", x, y - 1);
  }
}

interface Point {
  x: number;
  y: number;
}

function drawPickups(
  ctx: Ctx,
  state: GameState,
  art: Art,
  cam: Point,
  calm: boolean
): void {
  const bob = calm ? 0 : Math.round(Math.sin(state.frame / 10));
  const images: Record<string, Baked> = {
    meat: art.meat,
    rune: art.rune,
    shard: art.shard,
  };
  for (const item of state.pickups) {
    if (!item.taken) {
      const x = item.x - 3 - cam.x;
      ctx.drawImage(images[item.kind].right, x, item.y - 2 + bob - cam.y);
    }
  }
}

/** Not drawn this frame: dead, blinking after a hit, or a rock regrowing. */
function enemyHidden(e: Enemy, calm: boolean): boolean {
  const blinking = e.flash > 0 && !calm && e.flash % 4 < 2;
  const regrowing = e.kind === "rock" && e.phase === ROCK_GONE;
  return !e.alive || blinking || regrowing;
}

/** A rock about to drop or a Warden about to leap. */
const enemyWarning = (e: Enemy) =>
  (e.kind === "rock" && e.phase === ROCK_WARN) ||
  (e.kind === "warden" && e.phase === WARDEN_WINDUP);

/** A one-pixel shake for a warning, when motion is allowed. */
function enemyShake(e: Enemy, calm: boolean): number {
  return enemyWarning(e) && !calm ? (Math.floor(e.t / 2) % 2) * 2 - 1 : 0;
}

/**
 * A still "!" over a warning enemy: the telegraph that stays when reduced
 * motion turns the shake off. Under a rock it hangs below, over the path.
 */
function drawWarning(ctx: Ctx, e: Enemy, cam: Point): void {
  const x = Math.round(e.x + e.w / 2 - 1 - cam.x);
  const y = Math.round((e.kind === "rock" ? e.y + e.h + 3 : e.y - 14) - cam.y);
  rect(ctx, OUTLINE, x - 1, y - 1, 4, 11);
  rect(ctx, "#ffd060", x, y, 2, 6);
  rect(ctx, "#ffd060", x, y + 7, 2, 2);
}

function drawEnemies(
  ctx: Ctx,
  state: GameState,
  art: Art,
  cam: Point,
  calm: boolean
): void {
  for (const e of state.enemies) {
    if (enemyHidden(e, calm)) {
      continue;
    }
    if (e.kind === "wave") {
      drawWave(ctx, e, cam, calm ? 0 : state.frame);
      continue;
    }
    const baked = enemySprite(art, e, state.frame);
    if (!baked) {
      drawGnats(ctx, e, cam, calm);
      continue;
    }
    const img = e.dir > 0 ? baked.left : baked.right;
    // Sprites leave two blank rows under the feet.
    const x = Math.round(e.x + e.w / 2 - img.width / 2 - cam.x);
    const y = Math.round(e.y + e.h - (img.height - 2) - cam.y);
    ctx.drawImage(img, x + enemyShake(e, calm), y);
    if (enemyWarning(e)) {
      drawWarning(ctx, e, cam);
    }
  }
}

function drawPlayer(
  ctx: Ctx,
  state: GameState,
  art: Art,
  cam: Point,
  calm: boolean
): void {
  const p = state.player;
  const flicker = p.invuln > 0 && Math.floor(p.invuln / 4) % 2 === 0;
  if (flicker && !calm) {
    return;
  }
  // Reduced motion: no blinking, a steady see-through orc instead.
  const alpha = calm && p.invuln > 0 ? 0.6 : 1;
  const baked = art.orc[orcFrame(state)];
  const img = p.facing > 0 ? baked.right : baked.left;
  const x = p.facing > 0 ? p.x - 2 : p.x - 8;
  if (p.dash > 0 && !calm) {
    for (let i = 1; i <= 3; i++) {
      const tx = Math.round(p.x + p.w / 2 - p.facing * (6 + i * 5) - cam.x);
      rect(ctx, "#fff6b0", tx, Math.round(p.y + 4 + i * 3 - cam.y), 4, 1);
    }
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, Math.round(x - cam.x), Math.round(p.y + p.h - 19 - cam.y));
  ctx.globalAlpha = 1;

  const hitbox = attackHitbox(p);
  if (hitbox && !calm) {
    const sx = Math.round(hitbox.x + hitbox.w / 2 - cam.x);
    const sy = Math.round(hitbox.y + 4 - cam.y);
    rect(ctx, "#fff6b0", sx, sy, 2, 2);
    rect(ctx, "#fff6b0", sx + 4 * p.facing, sy + 5, 2, 2);
  }
}

function cameraFor(state: GameState, calm: boolean): Point {
  const shaking = !calm && state.shake > 0;
  const shakeX = shaking ? Math.round(Math.sin(state.frame * 2.3) * 2) : 0;
  const shakeY = shaking ? Math.round(Math.cos(state.frame * 3.1)) : 0;
  return {
    x: Math.round(state.camera.x) + shakeX,
    y: Math.round(state.camera.y) + shakeY,
  };
}

export function renderGame(
  ctx: Ctx,
  state: GameState,
  art: Art,
  options: RenderOptions
): void {
  const calm = options.reduceMotion;
  const cam = cameraFor(state, calm);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art.sky, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const parallax = calm ? 0 : 1;
  drawParallax(ctx, art.far, cam.x * 0.2 * parallax);
  drawParallax(ctx, art.mid, cam.x * 0.45 * parallax);
  drawTiles(ctx, state, art, cam, calm);
  const totem = state.status === "won" ? art.totem.lit : art.totem.unlit;
  ctx.drawImage(totem, state.goal.x - 2 - cam.x, state.goal.y - 4 - cam.y);
  drawPickups(ctx, state, art, cam, calm);
  drawEnemies(ctx, state, art, cam, calm);
  drawPlayer(ctx, state, art, cam, calm);
}

/** A still picture of a biome (sky, hills, ground, the orc) as a data URL. */
export function biomePoster(art: Art): string {
  const [canvas, ctx] = makeCanvas(VIEW_WIDTH, VIEW_HEIGHT);
  ctx.drawImage(art.sky, 0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawParallax(ctx, art.far, 40);
  drawParallax(ctx, art.mid, 80);
  const groundY = VIEW_HEIGHT - TILE * 2;
  for (let x = 0; x < VIEW_WIDTH; x += TILE) {
    ctx.drawImage(art.ground.top[(x / TILE) % 4], x, groundY);
    ctx.drawImage(art.ground.inner[(x / TILE + 1) % 4], x, groundY + TILE);
  }
  ctx.drawImage(art.orc.idle.right, VIEW_WIDTH / 2 - 10, groundY - 19);
  return canvas.toDataURL();
}
