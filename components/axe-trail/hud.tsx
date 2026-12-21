import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import HealthBar from "@/components/ui/8bit/health-bar";
import { Kbd } from "@/components/ui/8bit/kbd";
import XpBar from "@/components/ui/8bit/xp-bar";
import { formatTime } from "@/lib/games/axe-trail/save";
import { HEART_ROWS } from "@/lib/games/axe-trail/sprites";

export interface HudState {
  /** The boss's hit points while it is awake, else null. */
  bossHp: number | null;
  bossMax: number;
  hearts: number;
  maxHearts: number;
  progress: number;
  runes: number;
  runesTotal: number;
  seconds: number;
  shards: number;
}

const HEART_RECTS = HEART_ROWS.flatMap((row, y) =>
  row.split("").flatMap((ch, x) => (ch === "." ? [] : [{ ch, x, y }]))
);

function heartColor(ch: string, full: boolean): string {
  if (ch === "k") {
    return "#141414";
  }
  if (!full) {
    return "#9a9284";
  }
  return ch === "H" ? "#ff9a8a" : "#d0301e";
}

function Heart({ full }: { full: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4 sm:size-5"
      shapeRendering="crispEdges"
      viewBox="0 0 7 6"
    >
      {HEART_RECTS.map(({ ch, x, y }) => (
        <rect
          fill={heartColor(ch, full)}
          height="1"
          key={`${x}-${y}`}
          width="1"
          x={x}
          y={y}
        />
      ))}
    </svg>
  );
}

export function Hud({
  hud,
  levelLabel,
  onPause,
}: {
  hud: HudState;
  levelLabel: string;
  onPause: () => void;
}) {
  const hearts = Array.from(
    { length: hud.maxHearts },
    (_, i) => i < hud.hearts
  );
  return (
    <div className="retro flex flex-wrap items-center gap-x-3 gap-y-2 text-[10px] sm:text-xs">
      <div
        aria-label={`${hud.hearts} of ${hud.maxHearts} hearts`}
        className="flex items-center gap-1"
        role="img"
      >
        {hearts.map((full, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: hearts are a fixed row of slots
          <Heart full={full} key={i} />
        ))}
      </div>
      <Badge className="text-[10px]">Shards {hud.shards}</Badge>
      <Badge className="text-[10px]" variant="outline">
        Runes {hud.runes}/{hud.runesTotal}
      </Badge>
      <span className="text-muted-foreground">{levelLabel}</span>
      <span className="tabular-nums">{formatTime(hud.seconds)}</span>
      <Button
        className="ml-auto h-8 px-2 text-[10px]"
        onClick={onPause}
        size="sm"
        variant="outline"
      >
        Pause <Kbd className="hidden text-[9px] sm:inline-flex">Esc</Kbd>
      </Button>
    </div>
  );
}

export function BossBar({ hp, max }: { hp: number; max: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="retro shrink-0 text-[10px]">Rust Warden</span>
      <div className="min-w-0 flex-1">
        <HealthBar
          aria-label="The Rust Warden's health"
          className="h-3"
          value={Math.round((hp / max) * 100)}
        />
      </div>
    </div>
  );
}

export function LevelProgress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <span className="retro shrink-0 text-[10px]">Totem</span>
      <div className="min-w-0 flex-1">
        <XpBar
          aria-label="Distance to the totem"
          className="h-3"
          value={Math.round(value * 100)}
        />
      </div>
    </div>
  );
}
