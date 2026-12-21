import { describe, expect, it } from "vitest";

import {
  createEnemy,
  WARDEN_LEAP,
  WARDEN_RECOIL,
  WARDEN_SLEEP,
  WARDEN_STUNNED,
  WARDEN_WALK,
} from "@/lib/games/axe-trail/enemies";
import {
  advanceGame,
  bossAlive,
  bossOf,
  createGame,
  retryFromCheckpoint,
  stepGame,
} from "@/lib/games/axe-trail/engine";
import { type LevelDef, TILE } from "@/lib/games/axe-trail/levels";
import {
  consumePresses,
  createInput,
  type GameInput,
  type GameState,
  GRAVITY,
  JUMP_VELOCITY,
  overlaps,
  STEP,
} from "@/lib/games/axe-trail/world";

/** A test level; puts an out-of-reach totem top right when it has none. */
const level = (
  rows: string[],
  biome: LevelDef["biome"] = "forest"
): LevelDef => {
  const hasGoal = rows.some((row) => row.includes("G"));
  const withGoal = hasGoal
    ? rows
    : [`${rows[0].slice(0, -1)}G`, ...rows.slice(1)];
  return { biome, id: "test", name: "Test", rows: withGoal };
};

const FLAT = level([
  "....................",
  "....................",
  "....................",
  "..P..............G..",
  "####################",
  "####################",
]);

/** Steps the game `frames` times with the input `hold` describes. */
function run(state: GameState, frames: number, hold: Partial<GameInput> = {}) {
  const input = { ...createInput(), ...hold };
  for (let i = 0; i < frames; i++) {
    stepGame(state, input);
    consumePresses(input);
  }
  return input;
}

function settle(state: GameState) {
  run(state, 10);
  expect(state.player.grounded).toBe(true);
}

/** A frog standing on the orc's floor, for contact tests. */
const bossLessEnemy = (state: GameState) => {
  const frog = createEnemy(500, "frog", 0, 0);
  frog.y = state.player.y + state.player.h - frog.h;
  return frog;
};

const eventTypes = (state: GameState) => state.events.map((e) => e.type);

describe("Axe Trail engine", () => {
  it("starts standing at P with full hearts", () => {
    const state = createGame(FLAT);
    settle(state);
    expect(state.player.y + state.player.h).toBe(4 * TILE);
    expect(state.hearts).toBe(3);
    expect(state.status).toBe("playing");
  });

  it("runs right and stops at the level edge", () => {
    const state = createGame(FLAT);
    settle(state);
    const startX = state.player.x;
    run(state, 30, { right: true });
    expect(state.player.x).toBeGreaterThan(startX + 30);
    expect(state.player.facing).toBe(1);
  });

  it("jumps about three tiles when held, less when tapped", () => {
    const peak = (holdFrames: number) => {
      const state = createGame(FLAT);
      settle(state);
      const floor = state.player.y;
      let top = floor;
      const input = { ...createInput(), jumpHeld: true, jumpPressed: true };
      for (let i = 0; i < 60; i++) {
        input.jumpHeld = i < holdFrames;
        stepGame(state, input);
        consumePresses(input);
        top = Math.min(top, state.player.y);
      }
      return floor - top;
    };
    const ideal = (JUMP_VELOCITY * JUMP_VELOCITY) / (2 * GRAVITY);
    expect(peak(60)).toBeGreaterThan(ideal - 4);
    expect(peak(60)).toBeLessThan(ideal + 4);
    expect(peak(2)).toBeLessThan(ideal / 2);
  });

  it("forgives a late jump off a ledge (coyote time)", () => {
    const ledge = level([
      "..........",
      "..........",
      "..P.......",
      "#####.....",
      "#####.....",
    ]);
    const jumpAfter = (framesPastEdge: number) => {
      const state = createGame(ledge);
      settle(state);
      const input = { ...createInput(), right: true };
      while (state.player.grounded) {
        stepGame(state, input);
      }
      run(state, framesPastEdge, { right: true });
      run(state, 1, { jumpHeld: true, jumpPressed: true, right: true });
      return state.player.vy < 0;
    };
    expect(jumpAfter(3)).toBe(true);
    expect(jumpAfter(12)).toBe(false);
  });

  it("buffers a jump pressed just before landing", () => {
    const state = createGame(FLAT);
    settle(state);
    state.player.y -= 24;
    state.player.grounded = false;
    let pressedAt = -1;
    for (let i = 0; i < 60 && pressedAt < 0; i++) {
      const p = state.player;
      const gap = 4 * TILE - (p.y + p.h);
      const press = p.vy > 0 && gap < p.vy * STEP * 4;
      run(state, 1, { jumpHeld: true, jumpPressed: press });
      if (press) {
        pressedAt = i;
        expect(state.player.grounded).toBe(false);
      }
    }
    expect(pressedAt).toBeGreaterThan(0);
    run(state, 6, { jumpHeld: true });
    expect(state.player.vy).toBeLessThan(0);
  });

  it("lands on a one-way plank from below", () => {
    const plank = level([
      "..........",
      "..........",
      "..===.....",
      "..........",
      "..P.......",
      "##########",
    ]);
    const state = createGame(plank);
    settle(state);
    run(state, 40, { jumpHeld: true, jumpPressed: true });
    run(state, 20);
    expect(state.player.grounded).toBe(true);
    expect(state.player.y + state.player.h).toBe(2 * TILE);
  });

  it("chops a Stumpling with one swing and drops a shard", () => {
    const arena = level(["............", "..P.s.......", "############"]);
    const state = createGame(arena);
    state.enemies[0].x = state.player.x + 14;
    run(state, 1, { attackPressed: true });
    let killed = false;
    for (let i = 0; i < 12; i++) {
      run(state, 1);
      killed ||= eventTypes(state).includes("kill");
    }
    expect(killed).toBe(true);
    expect(state.enemies[0].alive).toBe(false);
    expect(state.pickups.some((p) => p.kind === "shard")).toBe(true);
  });

  it("needs two swings for a Thornback", () => {
    const arena = level(["............", "..P.b.......", "############"]);
    const state = createGame(arena);
    const beetle = state.enemies[0];
    const swing = () => {
      beetle.x = state.player.x + 14;
      beetle.knock = 0;
      run(state, 1, { attackPressed: true });
      run(state, 16);
    };
    swing();
    expect(beetle.alive).toBe(true);
    expect(beetle.hp).toBe(1);
    swing();
    expect(beetle.alive).toBe(false);
  });

  it("breaks crates with the axe", () => {
    const crates = level(["..........", "..P.C.H...", "##########"]);
    const state = createGame(crates);
    settle(state);
    run(state, 1, { attackPressed: true });
    run(state, 16);
    expect(state.tiles[1][4]).toBe(".");
    expect(state.pickups.some((p) => p.kind === "shard")).toBe(true);
  });

  it("loses a heart on contact, then is safe for a moment", () => {
    const arena = level(["............", "..P.s.......", "############"]);
    const state = createGame(arena);
    state.enemies[0].x = state.player.x + 4;
    run(state, 1);
    expect(state.hearts).toBe(2);
    expect(state.player.invuln).toBeGreaterThan(0);
    state.enemies[0].x = state.player.x;
    run(state, 1);
    expect(state.hearts).toBe(2);
  });

  it("ends in game over at zero hearts, and Retry refills them", () => {
    const arena = level(["............", "..P.s.......", "############"]);
    const state = createGame(arena);
    for (let i = 0; i < 3; i++) {
      state.player.invuln = 0;
      state.enemies[0].x = state.player.x;
      state.enemies[0].y = state.player.y;
      run(state, 1);
    }
    expect(state.status).toBe("gameover");
    retryFromCheckpoint(state);
    expect(state.status).toBe("playing");
    expect(state.hearts).toBe(3);
  });

  it("sends a fall back to the checkpoint for a heart", () => {
    const pit = level([
      "................",
      "..P...K.........",
      "#########...####",
      "#########...####",
    ]);
    const runUntilRespawn = (state: GameState) => {
      for (let i = 0; i < 400; i++) {
        run(state, 1, { right: true });
        if (eventTypes(state).includes("respawn")) {
          return;
        }
      }
    };
    const state = createGame(pit);
    runUntilRespawn(state);
    expect(state.checkpointsReached.size).toBe(1);
    expect(state.hearts).toBe(2);
    expect(Math.floor(state.player.x / TILE)).toBe(6);

    const safe = createGame(pit, { maxHearts: 3, safePits: true });
    runUntilRespawn(safe);
    expect(eventTypes(safe)).toContain("respawn");
    expect(safe.hearts).toBe(3);
  });

  it("hurts on thorns", () => {
    const thorns = level(["............", "..P.^^^^....", "############"]);
    const state = createGame(thorns);
    run(state, 40, { right: true });
    expect(state.hearts).toBeLessThan(3);
  });

  it("collects shards, meat and runes, and wins at the totem", () => {
    const course = level([
      "..............",
      "..P.oMR....G..",
      "##############",
    ]);
    const state = createGame(course);
    state.hearts = 2;
    run(state, 120, { right: true });
    expect(state.shards).toBe(1);
    expect(state.hearts).toBe(3);
    expect(state.runes).toBe(1);
    expect(state.status).toBe("won");
  });

  it("gives a heart back every 50 shards", () => {
    const state = createGame(FLAT);
    state.hearts = 1;
    state.shards = 49;
    state.pickups.push({
      h: 12,
      id: 999,
      kind: "shard",
      taken: false,
      w: 10,
      x: state.player.x,
      y: state.player.y,
    });
    run(state, 1);
    expect(state.shards).toBe(50);
    expect(state.hearts).toBe(2);
  });

  it("chop-dashes about five tiles, from Bog Hollow on only", () => {
    const rows = [
      "......................",
      "..P...................",
      "######################",
    ];
    const dashFrom = (biome: LevelDef["biome"]) => {
      const state = createGame(level(rows, biome));
      settle(state);
      const x = state.player.x;
      run(state, 1, { dashPressed: true });
      run(state, 14);
      return state.player.x - x;
    };
    expect(dashFrom("forest")).toBeLessThan(TILE);
    const bog = dashFrom("bog");
    expect(bog).toBeGreaterThan(TILE * 4);
    expect(bog).toBeLessThan(TILE * 6);
  });

  it("still shields the orc on the dash's last frame", () => {
    const state = createGame(
      level(["..............", "..P...........", "##############"], "bog")
    );
    settle(state);
    run(state, 1, { dashPressed: true });
    run(state, 10);
    expect(state.player.dash).toBe(1);
    const frog = { ...bossLessEnemy(state), x: state.player.x + 12 };
    state.enemies.push(frog);
    run(state, 1);
    expect(state.hearts).toBe(3);
    expect(state.player.dash).toBe(0);
  });

  it("dashes once per jump", () => {
    const state = createGame(
      level(["..............", "..P...........", "##############"], "bog")
    );
    settle(state);
    run(state, 1, { jumpHeld: true, jumpPressed: true });
    run(state, 4, { jumpHeld: true });
    run(state, 1, { dashPressed: true });
    expect(state.player.dash).toBeGreaterThan(0);
    run(state, 12);
    expect(state.player.grounded).toBe(false);
    state.player.dashCooldown = 0;
    run(state, 1, { dashPressed: true });
    expect(state.player.dash).toBe(0);
  });

  it("breaks a whole cracked wall with the dash, not the axe", () => {
    const rows = [
      "............",
      "......x.....",
      "......x.....",
      "..P...x.....",
      "############",
    ];
    const chopped = createGame(level(rows, "bog"));
    settle(chopped);
    chopped.player.x = 6 * TILE - chopped.player.w - 2;
    run(chopped, 1, { attackPressed: true });
    run(chopped, 16);
    expect(chopped.tiles[3][6]).toBe("x");

    const dashed = createGame(level(rows, "bog"));
    settle(dashed);
    run(dashed, 1, { dashPressed: true });
    run(dashed, 14);
    expect(dashed.tiles[1][6]).toBe(".");
    expect(dashed.tiles[3][6]).toBe(".");
    expect(dashed.player.x).toBeGreaterThan(6 * TILE);
  });

  it("sinks a log you stand on, then brings it back", () => {
    const state = createGame(
      level(["........", "..P.....", "..__....", "........", "########"], "bog")
    );
    run(state, 30);
    expect(state.player.grounded).toBe(true);
    run(state, 40);
    expect(state.tiles[2][2]).toBe(".");
    run(state, 400);
    expect(state.tiles[2][2]).toBe("_");
  });

  it("sends a dip in the bog back to the checkpoint", () => {
    const state = createGame(
      level(["..........", "..P.......", "##~~~~~~~#", "##~~~~~~~#"], "bog")
    );
    for (let i = 0; i < 120 && !eventTypes(state).includes("respawn"); i++) {
      run(state, 1, { right: true });
    }
    expect(eventTypes(state)).toContain("splash");
    expect(state.hearts).toBe(2);
  });

  it("frogs hop at the orc when it comes close", () => {
    const state = createGame(
      level(["............", "..P....f....", "############"], "bog")
    );
    const frog = state.enemies[0];
    const startX = frog.x;
    run(state, 160);
    expect(frog.x).toBeLessThan(startX);
  });

  it("gnats drift around where they started", () => {
    const state = createGame(
      level(
        ["............", ".....g......", "..P.........", "############"],
        "bog"
      )
    );
    const gnats = state.enemies[0];
    const seen = new Set<number>();
    for (let i = 0; i < 120; i++) {
      run(state, 1);
      seen.add(Math.round(gnats.x));
    }
    expect(seen.size).toBeGreaterThan(20);
    expect(Math.abs(gnats.x - gnats.ox)).toBeLessThanOrEqual(36);
  });

  it("crumbles a ledge sooner than a log sinks", () => {
    const state = createGame(
      level(["........", "..P.....", "..mm....", "........", "########"], "ash")
    );
    run(state, 12);
    expect(state.player.grounded).toBe(true);
    expect(eventTypes(state)).toContain("crumble");
    run(state, 26);
    expect(state.tiles[2][2]).toBe(".");
    expect(state.player.grounded).toBe(false);
  });

  it("costs a heart and sends you back from lava", () => {
    const state = createGame(
      level(["..........", "..P.......", "##LLLLLLL#", "##LLLLLLL#"], "ash")
    );
    for (let i = 0; i < 120 && !eventTypes(state).includes("respawn"); i++) {
      run(state, 1, { right: true });
    }
    expect(eventTypes(state)).toContain("splash");
    expect(state.hearts).toBe(2);
  });

  it("drops a rock on an orc that stands under it, after a warning", () => {
    const rows = [
      "##########",
      "..r.......",
      "..........",
      "..P.......",
      "##########",
    ];
    const state = createGame(level(rows, "ash"));
    const rock = state.enemies[0];
    run(state, 20);
    expect(rock.y).toBe(rock.oy);
    expect(state.hearts).toBe(3);
    run(state, 40);
    expect(state.hearts).toBe(2);
  });

  it("lets a rock fall harmlessly behind an orc that keeps running", () => {
    const rows = [
      "##############",
      "..r...........",
      "..............",
      "..P...........",
      "##############",
    ];
    const state = createGame(level(rows, "ash"));
    run(state, 90, { right: true });
    expect(state.hearts).toBe(3);
    expect(eventTypes(state)).not.toContain("hurt");
  });

  it("swoops a cinder bat down at the orc", () => {
    const state = createGame(
      level(
        [
          "..........",
          "......v...",
          "..........",
          "..........",
          "..P.......",
          "##########",
        ],
        "ash"
      )
    );
    const bat = state.enemies[0];
    const startX = bat.x;
    let lowest = bat.y;
    for (let i = 0; i < 100; i++) {
      run(state, 1);
      lowest = Math.max(lowest, bat.y);
    }
    expect(lowest).toBeGreaterThan(bat.oy + TILE);
    expect(bat.x).toBeLessThan(startX);
  });

  it("wakes the Rust Warden, which leaps, slams and sends shockwaves", () => {
    const state = createGame(
      level(
        [
          "..................................",
          "..................................",
          "..P...........W.................G.",
          "##################################",
        ],
        "forge"
      )
    );
    const warden = bossOf(state);
    expect(warden?.phase).toBe(WARDEN_SLEEP);
    run(state, 40, { right: true });
    expect(warden?.phase).not.toBe(WARDEN_SLEEP);
    let leapt = false;
    let waves = 0;
    for (let i = 0; i < 400 && warden?.phase !== WARDEN_STUNNED; i++) {
      run(state, 1, { left: true });
      leapt ||= warden?.phase === WARDEN_LEAP;
      waves = Math.max(
        waves,
        state.enemies.filter((e) => e.kind === "wave" && e.alive).length
      );
    }
    expect(leapt).toBe(true);
    expect(warden?.phase).toBe(WARDEN_STUNNED);
    expect(waves).toBe(2);
  });

  it("never hurts the orc on the frames after a hit, even against a wall", () => {
    // The Warden stands against the level's right edge, the orc overlapping it.
    const state = createGame(
      level(["..........", "..........", "G....P..W.", "##########"], "forge")
    );
    const warden = bossOf(state);
    if (!warden) {
      throw new Error("no Warden in the test level");
    }
    settle(state);
    warden.phase = WARDEN_STUNNED;
    warden.t = 0;
    warden.x = state.player.x + 6;
    run(state, 1, { attackPressed: true });
    run(state, 4);
    expect(warden.phase).toBe(WARDEN_RECOIL);
    for (let i = 0; i < 40; i++) {
      run(state, 1);
      expect(eventTypes(state)).not.toContain("hurt");
    }
    expect(warden.hp).toBe(2);
    expect(state.hearts).toBe(3);
  });

  it("puts the Warden, its shockwaves and the orc's timers back on Retry", () => {
    const state = createGame(
      level(
        [
          "..................",
          "..................",
          "..P.K.......W....G",
          "##################",
        ],
        "forge"
      )
    );
    run(state, 30, { right: true });
    const warden = bossOf(state);
    if (!warden) {
      throw new Error("no Warden in the test level");
    }
    warden.hp = 1;
    warden.phase = WARDEN_STUNNED;
    state.enemies.push({ ...warden, id: 99, kind: "wave" });
    Object.assign(state.player, {
      coyote: 3,
      dashCooldown: 9,
      dashUsed: true,
      jumpBuffer: 4,
    });
    state.status = "gameover";
    retryFromCheckpoint(state);
    const fresh = bossOf(state);
    expect(fresh?.hp).toBe(3);
    expect(fresh?.phase).toBe(WARDEN_SLEEP);
    expect(state.enemies.some((e) => e.kind === "wave")).toBe(false);
    expect(state.player).toMatchObject({
      coyote: 0,
      dashCooldown: 0,
      dashUsed: false,
      grounded: false,
      jumpBuffer: 0,
    });
  });

  it("drops spent shockwaves from the enemy list", () => {
    const state = createGame(
      level(["............", "..P.........", "############"], "forge")
    );
    const wave = createEnemy(600, "wave", 8, 1);
    wave.alive = false;
    state.enemies.push(wave);
    run(state, 1);
    expect(state.enemies).not.toContain(wave);
  });

  it("keeps a swooping bat inside the level", () => {
    const state = createGame(
      level(
        ["v.........", "..........", "..........", ".P........", "##########"],
        "ash"
      )
    );
    const bat = state.enemies[0];
    for (let i = 0; i < 200; i++) {
      run(state, 1);
      expect(bat.x).toBeGreaterThanOrEqual(0);
      expect(bat.y).toBeGreaterThanOrEqual(0);
    }
  });

  it("only takes axe hits while stunned, and falls after three", () => {
    const state = createGame(
      level(["..........", "..........", "..P.W....G", "##########"], "forge")
    );
    const warden = bossOf(state);
    if (!warden) {
      throw new Error("no Warden in the test level");
    }
    settle(state);
    state.player.invuln = 10_000;
    warden.phase = WARDEN_WALK;
    run(state, 1, { attackPressed: true });
    run(state, 20);
    expect(warden.hp).toBe(3);
    for (let hit = 0; hit < 3; hit++) {
      warden.phase = WARDEN_STUNNED;
      warden.t = 0;
      warden.x = state.player.x + 14;
      run(state, 1, { attackPressed: true });
      run(state, 20);
    }
    expect(warden.alive).toBe(false);
    expect(bossAlive(state)).toBe(false);
  });

  it("keeps the totem dark while the Warden stands", () => {
    const state = createGame(
      level(["..........", "..PG...W..", "##########"], "forge")
    );
    for (let i = 0; i < 60 && !overlaps(state.player, state.goal); i++) {
      run(state, 1, { right: true });
    }
    expect(overlaps(state.player, state.goal)).toBe(true);
    expect(state.status).toBe("playing");
    const warden = bossOf(state);
    if (warden) {
      warden.alive = false;
    }
    run(state, 2);
    expect(state.status).toBe("won");
  });

  it("is deterministic for the same input", () => {
    const script = (state: GameState) => {
      run(state, 20, { right: true });
      run(state, 1, { jumpHeld: true, jumpPressed: true, right: true });
      run(state, 30, { jumpHeld: true, right: true });
      run(state, 1, { attackPressed: true });
      run(state, 40, { left: true });
      return JSON.stringify({ p: state.player, t: state.time });
    };
    expect(script(createGame(FLAT))).toBe(script(createGame(FLAT)));
  });

  it("banks leftover time between frames", () => {
    const state = createGame(FLAT);
    const input = createInput();
    let banked = advanceGame(state, input, STEP * 2.5);
    expect(state.frame).toBe(2);
    banked = advanceGame(state, input, banked + STEP * 0.6);
    expect(state.frame).toBe(3);
    expect(banked).toBeCloseTo(STEP * 0.1, 5);
  });
});
