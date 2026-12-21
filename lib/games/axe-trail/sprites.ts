// Axe Trail sprites: pixel rows, one palette letter per pixel ("." is empty).
// All art is original and drawn here; the renderer turns each sprite into a
// small canvas once, at load.

export type Palette = Readonly<Record<string, string>>;

export interface Sprite {
  readonly pal: Palette;
  readonly rows: readonly string[];
}

export const ORC_PALETTE: Palette = {
  a: "#fff6b0",
  b: "#b5651d",
  d: "#3d7d14",
  g: "#6cbf2a",
  k: "#121212",
  n: "#6b3a10",
  r: "#e8361c",
  R: "#d0301e",
  s: "#e2e2e2",
  S: "#8c8c8c",
  t: "#f3ecd2",
  w: "#7a4419",
};

/** 20 x 20, facing right, the axe raised. */
const ORC_IDLE_ROWS = [
  "............kkkkkkk.",
  "............ksswssk.",
  "....kkkkkkk.ssswsss.",
  "...kgggdgggkkSSwSSk.",
  ".kkgggggggggkkkwkkk.",
  ".kggggrggrggk.kwk...",
  "..kgggggggggk.kwk...",
  "...kgtkkkktgk.kwk...",
  "....kgggggggk.kwk...",
  "..kbbggggggbbkkwk...",
  ".kgbnbbbbbnbgggggk..",
  ".kggbbbbnbbbbkgggk..",
  ".kgkbbbbssbbbkkwk...",
  "..kkRRRRRRRRk.kwk...",
  "...kRRkRRkRRk.kwk...",
  "...kddk..kddk.kkk...",
  "..kbbnk..kbbnk......",
  "..kbbbbk.kbbbbk.....",
  "..kkkkkk.kkkkkkk....",
  "....................",
];

const withLegs = (legs: readonly string[]) =>
  [...ORC_IDLE_ROWS.slice(0, 15), ...legs, "...................."].slice(0, 20);

const ORC_RUN_A_ROWS = withLegs([
  "..kddk...kddk.kkk...",
  ".kbbnk....kbbk......",
  "kbbbk......kbbk.....",
  "kkkk........kkkk....",
]);

const ORC_RUN_B_ROWS = withLegs([
  "....kddddddk..kkk...",
  "....kbbkbbnk........",
  "...kbbbkkbbbk.......",
  "...kkkkkkkkkk.......",
]);

const ORC_JUMP_ROWS = withLegs([
  "...kddddddk...kkk...",
  "...kbbkkbbk.........",
  "....kkk.kkk.........",
  "....................",
]);

const SWING_PATCH = [
  ".......",
  "..aa...",
  "....a..",
  ".....a.",
  "......a",
  "......a",
  ".......",
  "....kkk",
  "....kss",
  "....kss",
  "gggwwws",
  "gggk.ss",
  "....kss",
  "....kss",
  "....kkk",
];

function swingFrom(base: readonly string[], patch: readonly string[]) {
  return base.map((row, y) => {
    const keep = y <= 2 ? 12 : 13;
    const cleared = y < 16 ? row.slice(0, keep).padEnd(20, ".") : row;
    const line = patch[y];
    if (!line) {
      return cleared;
    }
    const chars = cleared.split("");
    for (let i = 0; i < line.length; i++) {
      if (line[i] !== ".") {
        chars[13 + i] = line[i];
      }
    }
    return chars.join("");
  });
}

const ORC_SWING_ROWS = swingFrom(ORC_IDLE_ROWS, SWING_PATCH);

/** The chop-dash: the swing's forward axe over running legs. */
const ORC_DASH_ROWS = swingFrom(ORC_RUN_A_ROWS, [
  ".......",
  ".......",
  ".......",
  ".......",
  ".......",
  ".......",
  ".......",
  "....kkk",
  "....kss",
  "....kss",
  "gggwwws",
  "gggk.ss",
  "....kss",
  "....kss",
  "....kkk",
]);

export const ORC = {
  dash: { pal: ORC_PALETTE, rows: ORC_DASH_ROWS },
  idle: { pal: ORC_PALETTE, rows: ORC_IDLE_ROWS },
  jump: { pal: ORC_PALETTE, rows: ORC_JUMP_ROWS },
  runA: { pal: ORC_PALETTE, rows: ORC_RUN_A_ROWS },
  runB: { pal: ORC_PALETTE, rows: ORC_RUN_B_ROWS },
  swing: { pal: ORC_PALETTE, rows: ORC_SWING_ROWS },
} satisfies Record<string, Sprite>;

export type OrcFrame = keyof typeof ORC;

export const STUMPLING: Sprite = {
  pal: { b: "#9a5a26", k: "#121212", n: "#5e3412", y: "#ffe14d" },
  rows: [
    "................",
    "................",
    ".....kkkkkk.....",
    "....knnnnnnk....",
    "...kbbbbbbbbk...",
    "...knbnnnnbnk...",
    "...kbbbbbbbbk...",
    "...kbkkbbkkbk...",
    "...kbykbbykbk...",
    "...kbbbbbbbbk...",
    "...kbbnnnnbbk...",
    "...kbbbbbbbbk...",
    "..kbbkbbbbkbbk..",
    "..kkk.kkkk.kkk..",
    "................",
    "................",
  ],
};

export const STUMPLING_STEP: Sprite = {
  pal: STUMPLING.pal,
  rows: [
    ...STUMPLING.rows.slice(0, 12),
    "..kbbbkbbkbbbk..",
    "...kk.kkkk.kk...",
    "................",
    "................",
  ],
};

export const THORNBACK: Sprite = {
  pal: { k: "#121212", p: "#5b347f", P: "#9466c4", t: "#f3ecd2", y: "#ffe14d" },
  rows: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "......k.k.k.....",
    ".....ktktktk....",
    "....kppppppk....",
    "...kpPpPpPppk...",
    "..kppppppppppk..",
    "..kpPpPpPpPppkk.",
    "..kppppppppppyk.",
    "...kkkkkkkkkkkk.",
    "...k.k..k..k....",
    "................",
    "................",
  ],
};

export const FROG: Sprite = {
  pal: { f: "#4f8f2a", k: "#121212", L: "#a8d86a", w: "#ffffff", y: "#121212" },
  rows: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "...kk......kk...",
    "..kwyk....kwyk..",
    "..kffffkkffffk..",
    ".kffffffffffffk.",
    ".kfLLLLLLLLLLfk.",
    "kffkkkkkkkkkkffk",
    "kfffk......kfffk",
    "kkkk........kkkk",
    "................",
    "................",
  ],
};

export const FROG_JUMP: Sprite = {
  pal: FROG.pal,
  rows: [
    "................",
    "................",
    "................",
    "...kk......kk...",
    "..kwyk....kwyk..",
    "..kffffkkffffk..",
    ".kffffffffffffk.",
    ".kfLLLLLLLLLLfk.",
    "..kkkkkkkkkkkk..",
    "..kfk......kfk..",
    ".kffk......kffk.",
    ".kfk........kfk.",
    ".kk..........kk.",
    "................",
    "................",
    "................",
  ],
};

export const ROCK: Sprite = {
  pal: { G: "#9a9aa6", g: "#6e6e78", k: "#121212" },
  rows: [
    "................",
    "................",
    "..kkkkkkkkkkkk..",
    "..kgggGgggggGk..",
    "..kggggggggggk..",
    "...kgGgggggGk...",
    "...kggggggggk...",
    "....kgggggGk....",
    "....kggggggk....",
    ".....kgggGk.....",
    ".....kggggk.....",
    "......kggk......",
    "......kggk......",
    ".......kk.......",
    "................",
    "................",
  ],
};

const BAT_PALETTE = { e: "#a8505e", k: "#121212", y: "#ffe14d" };

export const BAT_UP: Sprite = {
  pal: BAT_PALETTE,
  rows: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "k..............k",
    "kek..........kek",
    "keek..kkkk..keek",
    ".keekkeeeekkeek.",
    "..kkeeyeeyeekk..",
    "....keeeeeek....",
    ".....kkeekk.....",
    ".......kk.......",
    "................",
    "................",
  ],
};

export const BAT_DOWN: Sprite = {
  pal: BAT_PALETTE,
  rows: [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "......kkkk......",
    ".....keeeek.....",
    "..kkkeyeeyekkk..",
    ".keeeeeeeeeeeek.",
    "keek.keeeek.keek",
    "kk....kkkk....kk",
    "................",
    "................",
  ],
};

/** The Rust Warden, guardian of the Sky Forge. Its core opens when stunned. */
const WARDEN_ROWS = [
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "................................",
  "...........kkkkkkkkkk...........",
  "..........kIIIIIIIIIIk..........",
  "..........kIiiiiiiiiIk..........",
  "..........kiieeeeeeiik..........",
  "..........kiiiiiiiiiik..........",
  "...kkkkkkkkkkkkkkkkkkkkkkkkkk...",
  "..kIIIIkRRRRRRRRRRRRRRRRkIIIIk..",
  "..kIiiIkRrrrrrrrrrrrrrrRkIiiIk..",
  "..kIiiIkRrrrrkkkkkkrrrrRkIiiIk..",
  "..kIiiIkRrrrkcccccckrrrRkIiiIk..",
  "..kiiiikRrrrkcccccckrrrRkiiiik..",
  "..kiiiikRrrrkcccccckrrrRkiiiik..",
  "..kiiiikRrrrrkkkkkkrrrrRkiiiik..",
  "..kkkkkkRrrrrrrrrrrrrrrRkkkkkk..",
  "..kIIIIkkkkkkkkkkkkkkkkkkIIIIk..",
  "..kiiiik.krrrrrrrrrrrrk.kiiiik..",
  "..kkkkkk.krrrrkkkkrrrrk.kkkkkk..",
  "........krrrrk....krrrrk........",
  "........kiiiik....kiiiik........",
  "........kiiiik....kiiiik........",
  "........kIIIIIk..kIIIIIk........",
  "........kkkkkkk..kkkkkkk........",
  "................................",
  "................................",
];

const WARDEN_PALETTE = {
  e: "#ff5a2a",
  I: "#8a8a96",
  i: "#5a5a66",
  k: "#121212",
  R: "#c46a3a",
  r: "#8a4a2a",
};

export const WARDEN: Sprite = {
  pal: { ...WARDEN_PALETTE, c: "#4a1e0a" },
  rows: WARDEN_ROWS,
};

export const WARDEN_OPEN: Sprite = {
  pal: { ...WARDEN_PALETTE, c: "#ffe14d" },
  rows: WARDEN_ROWS,
};

export const SHARD: Sprite = {
  pal: { H: "#fff1a0", k: "#6a2a00", o: "#e8701e", y: "#ffb02e" },
  rows: [
    "................",
    "................",
    ".......kk.......",
    "......kyyk......",
    ".....kyHyok.....",
    "....kyHyyook....",
    "....kyyyyook....",
    "...kyyyyyoook...",
    "....kyyyoook....",
    "....kyyyoook....",
    ".....kyoook.....",
    "......kook......",
    ".......kk.......",
    "................",
    "................",
    "................",
  ],
};

export const MEAT: Sprite = {
  pal: { b: "#b5522a", B: "#e0845a", k: "#121212", n: "#7a2e14", w: "#f3ecd2" },
  rows: [
    "................",
    "................",
    "................",
    "....kkkk........",
    "...kbbbbk.......",
    "..kbBbbbbk......",
    "..kbbbbbbbk.....",
    "..kbbbbbbnk.....",
    "...kbbbbnnk.....",
    "....kknnk.kk....",
    "......kkwkwwk...",
    ".......kwwwwk...",
    "........kwk.k...",
    ".........k......",
    "................",
    "................",
  ],
};

export const RUNE: Sprite = {
  pal: { c: "#5ff0e0", k: "#121212", s: "#8a90a0", S: "#5c6270" },
  rows: [
    "................",
    "................",
    ".....kkkkkk.....",
    "....kSSSSSSk....",
    "...kSsssssSSk...",
    "...kSsscsssSk...",
    "...kSsscccsSk...",
    "...kSsscsssSk...",
    "...kSsscsssSk...",
    "...kSsscccsSk...",
    "...kSsssssSSk...",
    "...kSssssssSk...",
    "...kSSSSSSSSk...",
    "..kkkkkkkkkkkk..",
    "................",
    "................",
  ],
};

export const HEART_ROWS = [
  ".kk.kk.",
  "kRRkRRk",
  "kRHRRRk",
  ".kRRRk.",
  "..kRk..",
  "...k...",
];

export interface BiomePalette {
  dirt: string;
  dirtDark: string;
  far: string;
  /** Deep body, surface band, ripple highlight. */
  liquid: readonly [string, string, string];
  mid: string;
  sky: readonly [string, string];
  speck: string;
  top: string;
  topHighlight: string;
}

export const BIOME_PALETTES = {
  ash: {
    dirt: "#48434e",
    dirtDark: "#2c2830",
    far: "#5e2e33",
    liquid: ["#9a2a0c", "#e0461a", "#ffd060"],
    mid: "#3a1d24",
    sky: ["#2e1822", "#c45a3a"],
    speck: "#5e5866",
    top: "#6e6e78",
    topHighlight: "#9a9aa6",
  },
  bog: {
    dirt: "#4a3b2a",
    dirtDark: "#2e241a",
    far: "#6c8a6e",
    liquid: ["#1c3324", "#3f6a3a", "#a6c878"],
    mid: "#3e5a44",
    sky: ["#56705f", "#b9caa0"],
    speck: "#5e4b36",
    top: "#5f8f3a",
    topHighlight: "#8db85a",
  },
  forest: {
    dirt: "#8a5a2b",
    dirtDark: "#5e3b1a",
    far: "#7fb59a",
    liquid: ["#1f3c56", "#3d6b8a", "#a8d8f0"],
    mid: "#4f8c5c",
    sky: ["#6fb9ea", "#cdeeff"],
    speck: "#a8743c",
    top: "#6cbf2a",
    topHighlight: "#a6e35a",
  },
  forge: {
    dirt: "#4a4e5e",
    dirtDark: "#2a2d3a",
    far: "#b8c4f0",
    liquid: ["#9a2a0c", "#e0461a", "#ffd060"],
    mid: "#6a76b8",
    sky: ["#1a2250", "#7484d4"],
    speck: "#5e6274",
    top: "#8a8fa0",
    topHighlight: "#d0d4e0",
  },
} as const satisfies Record<string, BiomePalette>;
