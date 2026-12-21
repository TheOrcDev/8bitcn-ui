// Axe Trail progress, kept per browser. Every read and write is guarded:
// private windows and blocked storage just start fresh.

export interface LevelRecord {
  runes: number;
  time: number;
}

export interface SaveData {
  best: Record<string, LevelRecord>;
  /** Index of the furthest level the player may start. */
  unlocked: number;
}

const KEY = "axe-trail:v1";

export const EMPTY_SAVE: SaveData = { best: {}, unlocked: 0 };

const isRecord = (value: unknown): value is LevelRecord =>
  typeof value === "object" &&
  value !== null &&
  Number.isFinite((value as LevelRecord).runes) &&
  Number.isFinite((value as LevelRecord).time);

/** Keeps only well-formed best times; anything else in storage is dropped. */
function readBest(value: unknown): Record<string, LevelRecord> {
  if (typeof value !== "object" || value === null) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(value).filter(([, record]) => isRecord(record))
  );
}

/**
 * Reads saved progress. `unlocked` is clamped to the levels that exist, so
 * an edited or stale value (say 99) can't point past the last level.
 */
export function loadSave(levelCount: number): SaveData {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      return EMPTY_SAVE;
    }
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const unlocked = Number.isInteger(parsed.unlocked)
      ? Number(parsed.unlocked)
      : 0;
    return {
      best: readBest(parsed.best),
      unlocked: Math.max(0, Math.min(levelCount - 1, unlocked)),
    };
  } catch {
    return EMPTY_SAVE;
  }
}

export function writeSave(data: SaveData): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage is optional.
  }
}

/** Records a finished level: best time, most runes, and the next unlock. */
export function recordWin(
  data: SaveData,
  levelIndex: number,
  levelId: string,
  result: LevelRecord,
  levelCount: number
): SaveData {
  const previous = data.best[levelId];
  const best = {
    runes: Math.max(previous?.runes ?? 0, result.runes),
    time: previous ? Math.min(previous.time, result.time) : result.time,
  };
  return {
    best: { ...data.best, [levelId]: best },
    unlocked: Math.min(levelCount - 1, Math.max(data.unlocked, levelIndex + 1)),
  };
}

export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}
