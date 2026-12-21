// Axe Trail levels: plain text rows, one character per 16 px tile.
//
// Each level is written as segments (blocks of rows of equal width) so a
// change to one stretch reads as a small diff; `joinSegments` lines them up.
//
//   .  air                 #  ground              =  one-way plank
//   ^  thorns              C  crate (shard)       H  crate (meat)
//   o  ember shard         M  meat                R  runestone
//   K  checkpoint          G  totem (goal)        P  start
//   s  Stumpling           b  Thornback beetle

export type BiomeId = "forest" | "bog" | "ash" | "forge";

export interface LevelDef {
  readonly biome: BiomeId;
  readonly id: string;
  readonly name: string;
  readonly rows: readonly string[];
}

export const TILE = 16;

export const BIOME_NAMES: Record<BiomeId, string> = {
  ash: "Ash Cliffs",
  bog: "Bog Hollow",
  forest: "Pinewood Edge",
  forge: "Sky Forge",
};

export const BIOME_TAGLINES: Record<BiomeId, string> = {
  ash: "Ledges crumble. Rocks fall. Keep moving.",
  bog: "Logs sink, frogs hop. Chop-dash across the gaps.",
  forest: "Run, jump and chop your way to the first totem.",
  forge: "The Rust Warden guards the cold fire.",
};

/** Lines segments up side by side into one level. */
export function joinSegments(
  ...segments: readonly (readonly string[])[]
): string[] {
  const height = segments[0]?.length ?? 0;
  return Array.from({ length: height }, (_, row) =>
    segments.map((segment) => segment[row] ?? "").join("")
  );
}

const FOREST_1_1 = joinSegments(
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    ".......ooo......",
    "................",
    "..P.............",
    "################",
    "################",
  ],
  [
    "..............",
    "..............",
    "..............",
    "..............",
    "..............",
    "..............",
    "....o.........",
    "...o.o........",
    "..............",
    ".....##.......",
    "##..####...###",
    "##..####...###",
  ],
  [
    "..................",
    "..................",
    "..................",
    "..................",
    "...R..............",
    "..===.............",
    "..................",
    "......===.........",
    ".........o.o.o....",
    ".......s..........",
    "##################",
    "##################",
  ],
  [
    "....................",
    "....................",
    "....................",
    "...........R........",
    "..........===.......",
    "....................",
    "......===.....o.....",
    ".............===....",
    "..====..............",
    "....................",
    "######^^^^^^^^######",
    "####################",
  ],
  [
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "........C.......",
    ".......CC....M..",
    ".K....CCC...s...",
    "################",
    "################",
  ],
  [
    "......................",
    "......................",
    "......................",
    "......................",
    "......................",
    ".....o....o....o......",
    "......................",
    "......................",
    "....##...##...##......",
    "......................",
    "###...............####",
    "###...............####",
  ],
  [
    "..................",
    "..................",
    "..................",
    "..................",
    "..................",
    ".........R........",
    "........===.......",
    "..................",
    "...===............",
    ".....b.......G....",
    "##################",
    "##################",
  ]
);

export const LEVELS: readonly LevelDef[] = [
  { biome: "forest", id: "1-1", name: "Pinewood Edge", rows: FOREST_1_1 },
];

// --- Parsing ----------------------------------------------------------------

export type EntityChar = "s" | "b";
export type PickupChar = "o" | "M" | "R";

export interface ParsedLevel {
  readonly checkpoints: readonly { tx: number; ty: number }[];
  readonly def: LevelDef;
  readonly entities: readonly { ch: EntityChar; tx: number; ty: number }[];
  readonly goal: { tx: number; ty: number };
  readonly height: number;
  readonly pickups: readonly { ch: PickupChar; tx: number; ty: number }[];
  readonly start: { tx: number; ty: number };
  /** Tile characters only (entities, pickups and markers become air). */
  readonly tiles: readonly string[];
  readonly width: number;
}

export const TILE_CHARS = new Set([".", "#", "=", "^", "C", "H"]);
export const ENTITY_CHARS = new Set<string>(["s", "b"]);
export const PICKUP_CHARS = new Set<string>(["o", "M", "R"]);
export const MARKER_CHARS = new Set(["P", "G", "K"]);

interface Cell {
  ch: string;
  tx: number;
  ty: number;
}

/** Splits the rows into tiles and everything placed on them. */
function readCells(def: LevelDef, width: number) {
  const marks: Cell[] = [];
  const tiles = def.rows.map((row, ty) => {
    if (row.length !== width) {
      throw new Error(
        `Level ${def.id}: row ${ty} is ${row.length} wide, expected ${width}`
      );
    }
    let out = "";
    for (let tx = 0; tx < row.length; tx++) {
      const ch = row[tx];
      if (TILE_CHARS.has(ch)) {
        out += ch;
      } else {
        out += ".";
        marks.push({ ch, tx, ty });
      }
    }
    return out;
  });
  const unknown = marks.find(
    ({ ch }) =>
      !(ENTITY_CHARS.has(ch) || PICKUP_CHARS.has(ch) || MARKER_CHARS.has(ch))
  );
  if (unknown) {
    throw new Error(
      `Level ${def.id}: unknown tile "${unknown.ch}" at ${unknown.tx},${unknown.ty}`
    );
  }
  return { marks, tiles };
}

function exactlyOne(def: LevelDef, marks: readonly Cell[], ch: string) {
  const found = marks.filter((m) => m.ch === ch);
  if (found.length !== 1) {
    throw new Error(
      `Level ${def.id}: needs exactly one "${ch}", found ${found.length}`
    );
  }
  return { tx: found[0].tx, ty: found[0].ty };
}

export function parseLevel(def: LevelDef): ParsedLevel {
  const height = def.rows.length;
  const width = def.rows[0]?.length ?? 0;
  const { marks, tiles } = readCells(def, width);
  const at = ({ tx, ty }: Cell) => ({ tx, ty });
  return {
    checkpoints: marks.filter((m) => m.ch === "K").map(at),
    def,
    entities: marks
      .filter((m) => ENTITY_CHARS.has(m.ch))
      .map((m) => ({ ch: m.ch as EntityChar, tx: m.tx, ty: m.ty })),
    goal: exactlyOne(def, marks, "G"),
    height,
    pickups: marks
      .filter((m) => PICKUP_CHARS.has(m.ch))
      .map((m) => ({ ch: m.ch as PickupChar, tx: m.tx, ty: m.ty })),
    start: exactlyOne(def, marks, "P"),
    tiles,
    width,
  };
}
