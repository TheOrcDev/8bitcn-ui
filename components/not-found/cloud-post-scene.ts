// Cloud Post: a full-page 8-bit screensaver. A mail balloon carries a sealed
// letter between two floating postboxes and keeps sailing past the landing,
// dropping letters into the wind, while the sky turns from day to night.
//
// Drawn on a small canvas (about 200 logical pixels tall) scaled up by a whole
// number of device pixels, so every pixel stays crisp. Plain canvas 2D, no
// library; one requestAnimationFrame loop that stops on a hidden tab and
// never starts for reduced motion (that gets one calm still frame).

type Rgb = readonly [number, number, number];

interface Palette {
  cloud: Rgb;
  edge: Rgb;
  far: Rgb;
  /** 0 by day, 1 at night: stars, lamps, tint. */
  night: number;
  shade: Rgb;
  skyLow: Rgb;
  skyMid: Rgb;
  skyTop: Rgb;
}

const rgb = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

const palette = (
  colors: [string, string, string, string, string, string, string],
  night: number
): Palette => {
  const [skyTop, skyMid, skyLow, far, cloud, shade, edge] = colors.map(rgb);
  return { cloud, edge, far, night, shade, skyLow, skyMid, skyTop };
};

const DAY = palette(
  ["#2a7fd4", "#5fb8f0", "#b8ecff", "#9fd3f0", "#ffffff", "#cfe3f5", "#5b7fb8"],
  0
);
const DUSK = palette(
  ["#2d2463", "#c4517a", "#ffb36b", "#a65a7e", "#ffe1c7", "#f0957f", "#5a2a55"],
  0.35
);
const NIGHT = palette(
  ["#070b24", "#151c4d", "#2e2a66", "#2a3170", "#5862a3", "#3a4180", "#14173d"],
  1
);
const DAWN = palette(
  ["#24306e", "#8b5aa0", "#ffc38a", "#8a6fa8", "#ffe6d6", "#d79db5", "#4a3770"],
  0.45
);

/** The day: [phase, palette]. Phase 0 and 1 are the same moment. */
const SKY_CYCLE: readonly [number, Palette][] = [
  [0, DAY],
  [0.25, DAY],
  [0.37, DUSK],
  [0.5, NIGHT],
  [0.72, NIGHT],
  [0.85, DAWN],
  [1, DAY],
];

export const DAY_SECONDS = 40;
const BALLOON_SECONDS = 18;
/** The calm still frame for reduced motion: mid-morning, balloon parked. */
export const STILL_PHASE = 0.12;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const css = (c: Rgb, alpha = 1) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The sky's colours at a point of the day (0..1). */
export function paletteAt(phase: number): Palette {
  const p = ((phase % 1) + 1) % 1;
  let i = 0;
  while (i < SKY_CYCLE.length - 2 && p >= SKY_CYCLE[i + 1][0]) {
    i++;
  }
  const [from, a] = SKY_CYCLE[i];
  const [to, b] = SKY_CYCLE[i + 1];
  const t = smooth((p - from) / (to - from));
  return {
    cloud: mix(a.cloud, b.cloud, t),
    edge: mix(a.edge, b.edge, t),
    far: mix(a.far, b.far, t),
    night: lerp(a.night, b.night, t),
    shade: mix(a.shade, b.shade, t),
    skyLow: mix(a.skyLow, b.skyLow, t),
    skyMid: mix(a.skyMid, b.skyMid, t),
    skyTop: mix(a.skyTop, b.skyTop, t),
  };
}

/**
 * Canvas size for a viewport: logical pixels of a whole number of device
 * pixels each (about 200 logical pixels across the short side), covering it.
 */
export function layoutFor(width: number, height: number, dpr: number) {
  const side = Math.min(width, height * 1.2);
  const pixel = Math.max(2, Math.round((side * dpr) / 180));
  // At least 1 x 2 logical pixels, so a collapsed window can't break drawing.
  const w = Math.max(1, Math.ceil((width * dpr) / pixel));
  const h = Math.max(2, Math.ceil((height * dpr) / pixel));
  return { cssScale: pixel / dpr, h, pixel, w };
}

// --- Sprites ----------------------------------------------------------------

/** One fillRect per horizontal run of a colour. */
type Runs = [color: string, x: number, y: number, w: number][];

/** Pixel rows ("." is empty) to runs, using `colors` for each character. */
export function compile(
  rows: readonly string[],
  colors: Readonly<Record<string, string>>
): Runs {
  const runs: Runs = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      const color = colors[ch];
      if (color) {
        runs.push([color, x, y, end - x]);
      }
      x = end;
    }
  }
  return runs;
}

const INK = "#2b1d3a";

const BALLOON = compile(
  [
    "....ooooooo....",
    "..oorcrrrcroo..",
    ".orrcrrrrrcRRo.",
    ".orcrrrrrrrcRo.",
    "oyrcrrrrrrrcRRo",
    "oyrcrrrrrrrcRRo",
    "orrcrrrrrrrcRRo",
    "orrcrrrrrrrcRRo",
    ".orcrrrrrrrcRo.",
    ".orrcrrrrrcRRo.",
    "..orcrrrrrcRo..",
    "...oorcrcRoo...",
    ".....ooooo.....",
    ".....b...b.....",
    ".....b...b.....",
    "...ooooooooo...",
    "...oeeeeeeeo...",
    "...oeoeeeoeo...",
    "...oeeosoeeo...",
    "...oeeeeeeeo...",
    "...ooooooooo...",
  ],
  {
    R: "#a82a45",
    b: "#7a4a2a",
    c: "#fff3d6",
    e: "#fff8e8",
    o: INK,
    r: "#e8434f",
    s: "#e8434f",
    y: "#ffd27a",
  }
);
const BALLOON_W = 15;
const BALLOON_H = 21;

const POSTBOX = compile(
  [
    "..ooooo..",
    ".oRRRRRo.",
    "oRRRRRRRo",
    "ooooooooo",
    "oroooooro",
    "orrrrrrRo",
    "orrryrrRo",
    "orrrrrrRo",
    "orrrrrrRo",
    "ooooooooo",
    "...bbb...",
    "...bbb...",
  ],
  { R: "#a82a45", b: "#5a3a2a", o: INK, r: "#e8434f", y: "#ffd27a" }
);

const LAMP = compile(
  [
    ".ooo.",
    "oyyyo",
    "oyyyo",
    ".ooo.",
    "..b..",
    "..b..",
    "..b..",
    "..b..",
    "..b..",
  ],
  { b: "#5a3a2a", o: INK, y: "#ffe58a" }
);

/** A floating island: grass on top, earth tapering to a point. */
function islandRows(width: number): string[] {
  const rows: string[] = [];
  const line = (from: number, to: number, fill: (x: number) => string) => {
    let row = "";
    for (let x = 0; x < width; x++) {
      row += x >= from && x <= to ? fill(x) : ".";
    }
    rows.push(row);
  };
  line(2, width - 3, () => "G");
  line(1, width - 2, (x) => (x % 5 === 2 ? "g" : "G"));
  line(0, width - 1, () => "g");
  line(0, width - 1, (x) => (x % 7 === 3 ? "D" : "d"));
  const taper = [1, 3, 5, 8, 10, 12, 13];
  for (const [i, inset] of taper.entries()) {
    line(inset, width - 1 - inset, (x) =>
      i > 3 || x > width - 1 - inset - 3 || (x + i) % 6 === 0 ? "D" : "d"
    );
  }
  return rows;
}
const ISLAND_W = 30;
const ISLAND = compile(islandRows(ISLAND_W), {
  D: "#6b3f2a",
  G: "#86dc5a",
  d: "#a8693a",
  g: "#3f9a45",
});

// "404", two logical pixels per font pixel: the only address on the clouds.
const ADDRESS_FONT = [
  "o.o.ooo.o.o",
  "o.o.o.o.o.o",
  "ooo.o.o.ooo",
  "..o.o.o...o",
  "..o.ooo...o",
];
const ADDRESS: [number, number, number][] = compile(
  ADDRESS_FONT.flatMap((row) => {
    const wide = [...row].map((ch) => ch + ch).join("");
    return [wide, wide];
  }),
  { o: "x" }
).map(([, x, y, w]) => [x, y, w]);
const ADDRESS_W = 22;
const ADDRESS_H = 10;

const BIRD = [
  compile(["o...o", ".o.o.", "..o.."], { o: INK }),
  compile([".....", "oo.oo", "..o.."], { o: INK }),
];

const LETTER = [
  compile(["eeeee", "eoeoe", "eeoee", "eeeee"], { e: "#fff8e8", o: "#c9a98a" }),
  compile([".eee.", ".eoe.", ".eee.", ".eee."], { e: "#fff8e8", o: "#c9a98a" }),
];

function drawRuns(
  ctx: CanvasRenderingContext2D,
  runs: Runs,
  x: number,
  y: number
) {
  const ox = Math.round(x);
  const oy = Math.round(y);
  for (const [color, rx, ry, w] of runs) {
    ctx.fillStyle = color;
    ctx.fillRect(ox + rx, oy + ry, w, 1);
  }
}

// --- World ------------------------------------------------------------------

/** Small seeded random numbers, so every visit (and test) draws the same sky. */
function random(seed: number) {
  // Park–Miller: tiny, and good enough for scattering clouds and stars.
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}

/** A cloud as fill, underside-shade and edge runs (colours come per frame). */
interface CloudShape {
  edge: [number, number, number][];
  fill: [number, number, number][];
  h: number;
  shade: [number, number, number][];
  w: number;
}

function cloudShape(
  rand: () => number,
  width: number,
  fullTop = false
): CloudShape {
  const height = Math.max(5, Math.round(width * 0.38));
  const bumps = 3 + Math.floor(rand() * 2) + Math.floor(width / 14);
  const circles: [number, number, number][] = [];
  for (let i = 0; i < bumps; i++) {
    // Never taller than the cloud (a taller circle would be cut flat on
    // top); the middle bump is the tallest.
    // A full top (every bump at full height) leaves room for lettering.
    const middle = fullTop || i === Math.floor(bumps / 2);
    const r = height * (middle ? 0.5 : 0.28 + rand() * 0.2);
    const cx = r + (i / (bumps - 1)) * (width - 2 * r);
    circles.push([cx, height - r, r]);
  }
  const inside = (x: number, y: number) =>
    y < height &&
    circles.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r);
  const shape: CloudShape = {
    edge: [],
    fill: [],
    h: height,
    shade: [],
    w: width,
  };
  for (let y = 0; y < height; y++) {
    let x = 0;
    while (x < width) {
      const kind = (px: number) => {
        if (!inside(px + 0.5, y + 0.5)) {
          return "";
        }
        if (
          !(
            inside(px + 0.5, y - 0.5) &&
            inside(px - 0.5, y + 0.5) &&
            inside(px + 1.5, y + 0.5)
          ) ||
          y === height - 1
        ) {
          return "edge";
        }
        return inside(px + 0.5, y + 2.5) && y < height - 2 ? "fill" : "shade";
      };
      const k = kind(x);
      let end = x + 1;
      while (end < width && kind(end) === k) {
        end++;
      }
      if (k) {
        shape[k as "edge" | "fill" | "shade"].push([x, y, end - x]);
      }
      x = end;
    }
  }
  return shape;
}

interface Cloud {
  /** This one carries the lost address. */
  address?: boolean;
  shape: CloudShape;
  x: number;
  y: number;
}

interface CloudLayer {
  clouds: Cloud[];
  edge: boolean;
  /** How much of the far colour (distance haze) to mix in. */
  haze: number;
  /** Logical pixels a second, leftwards. */
  speed: number;
}

interface Particle {
  age: number;
  kind: "letter" | "bird" | "sparkle" | "meteor";
  phase: number;
  vx: number;
  vy: number;
  x: number;
  y: number;
}

interface World {
  balloonX: number;
  balloonY: number;
  h: number;
  islands: [number, number];
  islandY: number;
  layers: CloudLayer[];
  particles: Particle[];
  rand: () => number;
  sky: ImageData;
  stars: [number, number, number][];
  timers: { bird: number; letter: number; meteor: number; sparkle: number };
  w: number;
}

function makeLayer(
  rand: () => number,
  w: number,
  h: number,
  options: {
    count: number;
    size: [number, number];
    top: number;
    bottom: number;
    speed: number;
    haze: number;
    edge: boolean;
    address?: boolean;
  }
): CloudLayer {
  const clouds: Cloud[] = [];
  for (let i = 0; i < options.count; i++) {
    const address = options.address === true && i === 0;
    const shape = cloudShape(
      rand,
      address ? 46 : Math.round(lerp(options.size[0], options.size[1], rand())),
      address
    );
    clouds.push({
      address,
      shape,
      x: (i / options.count) * (w + shape.w) + rand() * 20 - shape.w / 2,
      y: Math.round(lerp(options.top, options.bottom, rand()) * h),
    });
  }
  return {
    clouds,
    edge: options.edge,
    haze: options.haze,
    speed: options.speed,
  };
}

function makeWorld(ctx: CanvasRenderingContext2D, w: number, h: number): World {
  const rand = random(404);
  const area = w / 200;
  const stars: [number, number, number][] = [];
  for (let i = 0; i < Math.round(70 * area * (h / 200)); i++) {
    stars.push([
      Math.floor(rand() * w),
      Math.floor(rand() * h * 0.62),
      rand() * 6.28,
    ]);
  }
  const gap = Math.min(w * 0.56, 220);
  const left = Math.round(w / 2 - gap / 2);
  return {
    balloonX: 0,
    balloonY: 0,
    h,
    islandY: Math.round(h * 0.6),
    islands: [left, left + Math.round(gap)],
    layers: [
      makeLayer(rand, w, h, {
        bottom: 0.3,
        count: Math.ceil(5 * area),
        edge: false,
        haze: 0.55,
        size: [12, 20],
        speed: 2.5,
        top: 0.08,
      }),
      makeLayer(rand, w, h, {
        bottom: 0.45,
        address: true,
        count: Math.ceil(4 * area),
        edge: true,
        haze: 0.25,
        size: [22, 34],
        speed: 6,
        top: 0.12,
      }),
      makeLayer(rand, w, h, {
        bottom: 0.32,
        count: Math.ceil(2 * area),
        edge: true,
        haze: 0,
        size: [38, 56],
        speed: 14,
        top: 0.02,
      }),
    ],
    particles: [],
    rand,
    sky: ctx.createImageData(w, h),
    stars,
    timers: { bird: 1.5, letter: 1.2, meteor: 2, sparkle: 0 },
    w,
  };
}

// --- Drawing ----------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const SKY_STEPS = 14;

/** The sky: three colours, quantised into bands with ordered dithering. */
function paintSky(ctx: CanvasRenderingContext2D, world: World, p: Palette) {
  const { h, sky, w } = world;
  const data = sky.data;
  const colorAt = (t: number) =>
    t < 0.55
      ? mix(p.skyTop, p.skyMid, t / 0.55)
      : mix(p.skyMid, p.skyLow, (t - 0.55) / 0.45);
  const bands: Rgb[] = [];
  for (let i = 0; i <= SKY_STEPS; i++) {
    bands.push(colorAt(i / SKY_STEPS));
  }
  for (let y = 0; y < h; y++) {
    const f = h > 1 ? (y / (h - 1)) * SKY_STEPS : 0;
    const band = Math.min(SKY_STEPS - 1, Math.floor(f));
    const threshold = (f - band) * 16;
    const a = bands[band];
    const b = bands[band + 1];
    const row = (y % 4) * 4;
    let i = y * w * 4;
    for (let x = 0; x < w; x++) {
      const c = BAYER[row + (x % 4)] < threshold ? b : a;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
      i += 4;
    }
  }
  ctx.putImageData(sky, 0, 0);
}

function disc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string
) {
  ctx.fillStyle = color;
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(Math.round(cx) - half, Math.round(cy) + dy, half * 2 + 1, 1);
  }
}

/**
 * How far the sun and the moon are along their arcs (0..1) at a point of the
 * day, or null while below the horizon. Any phase works: days repeat.
 */
export function celestial(phase: number) {
  const day = ((phase % 1) + 1) % 1;
  const sun = ((day + 0.1) % 1) / 0.52;
  const moon = (day - 0.4) / 0.5;
  return {
    moon: moon > 0 && moon < 1 ? moon : null,
    sun: sun < 1 ? sun : null,
  };
}

function paintSunAndMoon(
  ctx: CanvasRenderingContext2D,
  world: World,
  phase: number
) {
  const { h, w } = world;
  const arc = (t: number) => [
    w * (0.12 + 0.76 * t),
    // Rise and set behind the back cloud sea, not in open sky.
    h * 0.92 - Math.sin(Math.PI * t) * h * 0.76,
  ];
  const { moon, sun } = celestial(phase);
  if (sun !== null) {
    const [x, y] = arc(sun);
    disc(ctx, x, y, 11, "rgba(255,214,102,0.25)");
    disc(ctx, x, y, 8, "#ffb83d");
    disc(ctx, x, y, 6, "#ffe066");
  }
  if (moon !== null) {
    const [x, y] = arc(moon);
    disc(ctx, x, y, 9, "rgba(230,230,255,0.15)");
    disc(ctx, x, y, 6, "#f2f0dc");
    ctx.fillStyle = "#cfcbb0";
    ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 2, 2);
    ctx.fillRect(Math.round(x) + 2, Math.round(y) + 1, 1, 1);
    ctx.fillRect(Math.round(x) - 1, Math.round(y) + 3, 2, 1);
  }
}

function paintStars(
  ctx: CanvasRenderingContext2D,
  world: World,
  p: Palette,
  time: number
) {
  if (p.night < 0.05) {
    return;
  }
  for (const [x, y, phase] of world.stars) {
    const twinkle = 0.55 + 0.45 * Math.sin(time * 2.2 + phase * 3);
    ctx.fillStyle = `rgba(255,250,220,${(p.night * twinkle).toFixed(2)})`;
    ctx.fillRect(x, y, 1, 1);
    if (twinkle > 0.97 && p.night > 0.6) {
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }
}

function paintCloud(
  ctx: CanvasRenderingContext2D,
  shape: CloudShape,
  x: number,
  y: number,
  colors: { edge: string; fill: string; shade: string }
) {
  const ox = Math.round(x);
  for (const kind of ["fill", "shade", "edge"] as const) {
    ctx.fillStyle = colors[kind];
    for (const [rx, ry, rw] of shape[kind]) {
      ctx.fillRect(ox + rx, y + ry, rw, 1);
    }
  }
}

function paintLayer(
  ctx: CanvasRenderingContext2D,
  world: World,
  layer: CloudLayer,
  p: Palette,
  time: number
) {
  const fill = css(mix(p.cloud, p.far, layer.haze));
  const shade = css(mix(p.shade, p.far, layer.haze));
  const edge = layer.edge ? css(p.edge) : shade;
  const span = world.w + 80;
  for (const cloud of layer.clouds) {
    const x = ((((cloud.x - time * layer.speed) % span) + span) % span) - 60;
    paintCloud(ctx, cloud.shape, x, cloud.y, { edge, fill, shade });
    if (cloud.address) {
      const ax = Math.round(x + (cloud.shape.w - ADDRESS_W) / 2);
      const ay = cloud.y + cloud.shape.h - ADDRESS_H - 3;
      ctx.fillStyle = css(p.edge);
      for (const [rx, ry, rw] of ADDRESS) {
        ctx.fillRect(ax + rx, ay + ry, rw, 1);
      }
    }
  }
}

/** A rolling sea of clouds along the bottom. */
function paintCloudSea(
  ctx: CanvasRenderingContext2D,
  world: World,
  options: {
    base: number;
    amp: number;
    period: number;
    speed: number;
    top: string;
    body: string;
    edge: string;
  },
  time: number
) {
  const { h, w } = world;
  const offset = time * options.speed;
  for (let x = 0; x < w; x++) {
    const u = (x + offset) / options.period;
    const bump =
      Math.abs(Math.sin(u * Math.PI)) * options.amp +
      Math.abs(Math.sin(u * Math.PI * 0.37 + 1)) * options.amp * 0.6;
    const top = Math.round(h - options.base - bump);
    ctx.fillStyle = options.edge;
    ctx.fillRect(x, top, 1, 1);
    ctx.fillStyle = options.top;
    ctx.fillRect(x, top + 1, 1, 2);
    ctx.fillStyle = options.body;
    ctx.fillRect(x, top + 3, 1, h - top - 3);
  }
}

/** Where the balloon is at `time`: drifting between the postboxes, dipping, overshooting. */
const DRIFT: [share: number, lift: number][] = [
  [0.5, -30],
  [0.9, -32],
  [1, -2],
  [1.18, -14],
  [0.84, -36],
  [0.5, -30],
  [0.1, -32],
  [0, -2],
  [-0.18, -14],
  [0.16, -36],
  [0.5, -30],
];

function balloonAt(world: World, time: number) {
  const legs = DRIFT.length - 1;
  const f = ((((time / BALLOON_SECONDS) % 1) + 1) % 1) * legs;
  const i = Math.floor(f);
  const t = smooth(f - i);
  const share = lerp(DRIFT[i][0], DRIFT[i + 1][0], t);
  const lift = lerp(DRIFT[i][1], DRIFT[i + 1][1], t) * (world.h / 200);
  const [left, right] = world.islands;
  const x = lerp(left, right, share) - BALLOON_W / 2;
  const y = world.islandY - 12 - BALLOON_H + lift + Math.sin(time * 1.7) * 1.5;
  return [x, y] as const;
}

function paintIslands(
  ctx: CanvasRenderingContext2D,
  world: World,
  time: number
) {
  for (const [i, cx] of world.islands.entries()) {
    const bob = Math.round(Math.sin(time * 0.9 + i * 2) * 1.2);
    const top = world.islandY + bob;
    drawRuns(ctx, ISLAND, cx - ISLAND_W / 2, top);
    drawRuns(ctx, POSTBOX, cx - 4 - (i === 0 ? 3 : -3), top - 12 + 1);
    drawRuns(ctx, LAMP, cx + (i === 0 ? 7 : -12), top - 9 + 1);
  }
}

function lampGlow(
  ctx: CanvasRenderingContext2D,
  world: World,
  p: Palette,
  time: number
) {
  if (p.night < 0.2) {
    return;
  }
  for (const [i, cx] of world.islands.entries()) {
    const bob = Math.round(Math.sin(time * 0.9 + i * 2) * 1.2);
    const x = cx + (i === 0 ? 7 : -12) + 2;
    const y = world.islandY + bob - 9 + 1 + 1;
    const flicker = 0.85 + 0.15 * Math.sin(time * 9 + i);
    disc(
      ctx,
      x,
      y,
      7,
      `rgba(255,214,120,${(0.12 * p.night * flicker).toFixed(3)})`
    );
    disc(
      ctx,
      x,
      y,
      4,
      `rgba(255,224,140,${(0.22 * p.night * flicker).toFixed(3)})`
    );
    ctx.fillStyle = "#fff4b8";
    ctx.fillRect(x - 1, y - 1, 3, 2);
  }
}

function sparkle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  life: number
) {
  // A sparkle grows from a dot to a cross and back over its one-second life.
  const fromEdge = Math.min(life, 1 - life);
  let size = 0;
  if (fromEdge >= 0.35) {
    size = 2;
  } else if (fromEdge >= 0.2) {
    size = 1;
  }
  const px = Math.round(x);
  const py = Math.round(y);
  ctx.fillStyle = "#fff6b0";
  ctx.fillRect(px, py, 1, 1);
  if (size > 0) {
    ctx.fillRect(px - size, py, size * 2 + 1, 1);
    ctx.fillRect(px, py - size, 1, size * 2 + 1);
  }
}

// --- Simulation ---------------------------------------------------------------

const MAX_PARTICLES = 90;

function spawn(world: World, particle: Omit<Particle, "age" | "phase">) {
  if (world.particles.length < MAX_PARTICLES) {
    world.particles.push({ ...particle, age: 0, phase: world.rand() * 6.28 });
  }
}

function step(world: World, dt: number, time: number, p: Palette) {
  const { rand, timers } = world;
  timers.letter -= dt;
  if (timers.letter <= 0) {
    timers.letter = 1.6 + rand() * 1.6;
    spawn(world, {
      kind: "letter",
      vx: -(9 + rand() * 9),
      vy: 6 + rand() * 4,
      x: world.balloonX + 5,
      y: world.balloonY + 18,
    });
  }
  timers.sparkle -= dt;
  if (timers.sparkle <= 0) {
    timers.sparkle = 0.09;
    spawn(world, {
      kind: "sparkle",
      vx: -4,
      vy: -2,
      x: world.balloonX + rand() * 19 - 2,
      y: world.balloonY + rand() * 16 - 2,
    });
  }
  timers.bird -= dt;
  if (timers.bird <= 0) {
    timers.bird = 5 + rand() * 5;
    if (p.night < 0.6) {
      const y = world.h * (0.12 + rand() * 0.3);
      const speed = 16 + rand() * 10;
      const count = 3 + Math.floor(rand() * 3);
      for (let i = 0; i < count; i++) {
        spawn(world, {
          kind: "bird",
          vx: -speed,
          vy: 0,
          x: world.w + 6 + i * 7,
          y: y + (i % 2) * 4 + i,
        });
      }
    }
  }
  timers.meteor -= dt;
  if (timers.meteor <= 0) {
    timers.meteor = 2.5 + rand() * 3;
    if (p.night > 0.7) {
      spawn(world, {
        kind: "meteor",
        vx: -70,
        vy: 28,
        x: world.w * (0.4 + rand() * 0.6),
        y: world.h * rand() * 0.25,
      });
    }
  }
  const kept: Particle[] = [];
  for (const particle of world.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    if (particle.kind === "letter") {
      particle.y += Math.sin(time * 3 + particle.phase) * dt * 10;
    }
    const alive =
      particle.x > -12 &&
      particle.y < world.h + 8 &&
      (particle.kind !== "sparkle" || particle.age < 1) &&
      (particle.kind !== "meteor" || particle.age < 0.7);
    if (alive) {
      kept.push(particle);
    }
  }
  world.particles = kept;
}

function paintParticles(
  ctx: CanvasRenderingContext2D,
  world: World,
  time: number,
  kind: Particle["kind"]
) {
  for (const particle of world.particles) {
    if (particle.kind !== kind) {
      continue;
    }
    if (kind === "letter") {
      drawRuns(
        ctx,
        LETTER[Math.floor(time * 4 + particle.phase) % 2],
        particle.x,
        particle.y
      );
    } else if (kind === "bird") {
      drawRuns(
        ctx,
        BIRD[Math.floor(time * 6 + particle.phase) % 2],
        particle.x,
        particle.y
      );
    } else if (kind === "sparkle") {
      sparkle(ctx, particle.x, particle.y, particle.age);
    } else {
      const fade = 1 - particle.age / 0.7;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(255,250,230,${(fade * (1 - i / 6)).toFixed(2)})`;
        ctx.fillRect(
          Math.round(particle.x + i * 2.5),
          Math.round(particle.y - i),
          1,
          1
        );
      }
    }
  }
}

function paint(
  ctx: CanvasRenderingContext2D,
  world: World,
  time: number,
  phase: number,
  dt: number
) {
  // The day repeats: every part of the sky reads the wrapped phase.
  const dayPhase = ((phase % 1) + 1) % 1;
  const p = paletteAt(dayPhase);
  const [bx, by] = balloonAt(world, time);
  world.balloonX = bx;
  world.balloonY = by;
  if (dt > 0) {
    step(world, dt, time, p);
  }

  paintSky(ctx, world, p);
  paintStars(ctx, world, p, time);
  paintParticles(ctx, world, time, "meteor");
  paintSunAndMoon(ctx, world, dayPhase);
  paintLayer(ctx, world, world.layers[0], p, time);
  paintCloudSea(
    ctx,
    world,
    {
      amp: 7,
      base: world.h * 0.2,
      body: css(mix(p.far, p.skyLow, 0.2)),
      edge: css(mix(p.far, p.edge, 0.3)),
      period: 26,
      speed: 4,
      top: css(mix(p.far, p.cloud, 0.35)),
    },
    time
  );
  paintLayer(ctx, world, world.layers[1], p, time);
  paintParticles(ctx, world, time, "bird");
  paintIslands(ctx, world, time);
  drawRuns(ctx, BALLOON, bx, by);
  paintParticles(ctx, world, time, "letter");
  paintCloudSea(
    ctx,
    world,
    {
      amp: 6,
      base: world.h * 0.08,
      body: css(p.cloud),
      edge: css(p.edge),
      period: 18,
      speed: 11,
      top: css(mix(p.cloud, p.shade, 0.15)),
    },
    time
  );
  paintLayer(ctx, world, world.layers[2], p, time);

  if (p.night > 0.01) {
    ctx.fillStyle = `rgba(8,10,40,${(p.night * 0.32).toFixed(3)})`;
    ctx.fillRect(0, 0, world.w, world.h);
  }
  lampGlow(ctx, world, p, time);
  paintParticles(ctx, world, time, "sparkle");
}

// --- Mount ------------------------------------------------------------------

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * Starts the screensaver on `canvas` (which fills its positioned parent).
 * Returns a function that stops it and removes every listener.
 */
export function startCloudPost(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) {
    return () => {
      // No 2D canvas: the page keeps its plain sky.
    };
  }
  const motion = window.matchMedia(REDUCED_MOTION);
  let world = makeWorld(ctx, 1, 2);
  let frame = 0;
  let last = 0;
  let time = 0;

  /** Fits the canvas to its parent; false while the parent has no size. */
  const resize = () => {
    const parent = canvas.parentElement ?? document.body;
    const { width, height } = parent.getBoundingClientRect();
    if (width < 1 || height < 1) {
      return false;
    }
    const layout = layoutFor(width, height, window.devicePixelRatio || 1);
    canvas.width = layout.w;
    canvas.height = layout.h;
    const cssWidth = layout.w * layout.cssScale;
    const cssHeight = layout.h * layout.cssScale;
    canvas.style.width = `${cssWidth}px`;
    canvas.style.height = `${cssHeight}px`;
    canvas.style.left = `${Math.floor((width - cssWidth) / 2)}px`;
    canvas.style.top = `${Math.floor((height - cssHeight) / 2)}px`;
    world = makeWorld(ctx, layout.w, layout.h);
    return true;
  };

  const still = () => {
    paint(ctx, world, BALLOON_SECONDS * 0, STILL_PHASE, 0);
    // A few sparkles at rest, so the calm frame still shines.
    for (const [x, y] of [
      [0.2, 0.2],
      [0.7, 0.12],
      [0.85, 0.3],
    ] as const) {
      sparkle(ctx, world.w * x, world.h * y, 0.5);
    }
    canvas.dataset.state = "still";
  };

  const tick = (now: number) => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += dt;
    paint(ctx, world, time, time / DAY_SECONDS, dt);
    frame = requestAnimationFrame(tick);
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
  };

  const sync = () => {
    stop();
    if (motion.matches) {
      still();
    } else if (document.visibilityState === "visible") {
      canvas.dataset.state = "running";
      frame = requestAnimationFrame(tick);
    } else {
      canvas.dataset.state = "paused";
    }
  };

  // Resizing clears the canvas, so repaint at once (even while the loop
  // runs) instead of showing a blank frame until the next one.
  const onResize = () => {
    if (!resize()) {
      return;
    }
    if (motion.matches) {
      still();
    } else {
      paint(ctx, world, time, time / DAY_SECONDS, 0);
    }
  };

  resize();
  // The first frame paints at once, so the page never shows an empty sky.
  paint(ctx, world, 0, motion.matches ? STILL_PHASE : 0, 0);
  sync();
  motion.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("resize", onResize);

  return () => {
    stop();
    motion.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("resize", onResize);
  };
}
