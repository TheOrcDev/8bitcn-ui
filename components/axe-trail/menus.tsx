import ChapterIntro from "@/components/ui/8bit/blocks/chapter-intro";
import GameOver from "@/components/ui/8bit/blocks/game-over";
import PauseMenu from "@/components/ui/8bit/blocks/pause-menu";
import VictoryScreen from "@/components/ui/8bit/blocks/victory-screen";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { Label } from "@/components/ui/8bit/label";
import { Switch } from "@/components/ui/8bit/switch";
import {
  BIOME_NAMES,
  BIOME_TAGLINES,
  LEVELS,
  type LevelDef,
} from "@/lib/games/axe-trail/levels";
import { formatTime, type SaveData } from "@/lib/games/axe-trail/save";

export type Screen =
  | "title"
  | "levels"
  | "options"
  | "intro"
  | "playing"
  | "paused"
  | "pauseOptions"
  | "won"
  | "gameover";

export interface GameSettings {
  extraHearts: boolean;
  reduceMotion: boolean;
  safePits: boolean;
  slow: boolean;
  sound: boolean;
}

export interface LevelResult {
  runes: number;
  runesTotal: number;
  shards: number;
  time: number;
}

export interface MenuActions {
  goTo: (screen: Screen) => void;
  play: () => void;
  retry: () => void;
  setSettings: (update: (s: GameSettings) => GameSettings) => void;
  startLevel: (index: number) => void;
}

export interface MenusProps {
  actions: MenuActions;
  level: LevelDef;
  levelIndex: number;
  poster: string | undefined;
  result: LevelResult | null;
  save: SaveData;
  screen: Screen;
  settings: GameSettings;
}

function TitleCard({ actions, save }: Pick<MenusProps, "actions" | "save">) {
  const canContinue = save.unlocked > 0;
  return (
    <Card>
      <CardHeader className="items-center text-center">
        <CardTitle>
          <h2>Axe Trail</h2>
        </CardTitle>
        <CardDescription className="text-xs">
          Carry the fire home, one chop at a time.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {canContinue ? (
          <Button onClick={() => actions.startLevel(save.unlocked)}>
            Continue {LEVELS[save.unlocked]?.id}
          </Button>
        ) : null}
        <Button
          onClick={() => actions.startLevel(0)}
          variant={canContinue ? "outline" : "default"}
        >
          New game
        </Button>
        <Button onClick={() => actions.goTo("levels")} variant="outline">
          Levels
        </Button>
        <Button onClick={() => actions.goTo("options")} variant="outline">
          Options
        </Button>
      </CardContent>
    </Card>
  );
}

function LevelsCard({ actions, save }: Pick<MenusProps, "actions" | "save">) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Levels</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {LEVELS.map((def, index) => {
          const locked = index > save.unlocked;
          const best = save.best[def.id];
          return (
            <Button
              className="h-auto justify-between gap-3 py-2 text-left"
              disabled={locked}
              key={def.id}
              onClick={() => actions.startLevel(index)}
              variant="outline"
            >
              <span>
                {def.id} {locked ? "Locked" : def.name}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {best ? `${formatTime(best.time)} R${best.runes}` : ""}
              </span>
            </Button>
          );
        })}
        <Button onClick={() => actions.goTo("title")} variant="ghost">
          Back
        </Button>
      </CardContent>
    </Card>
  );
}

const SETTING_ROWS: readonly {
  hint: string;
  key: keyof GameSettings;
  label: string;
}[] = [
  { hint: "Chiptune sound effects, no music.", key: "sound", label: "Sound" },
  {
    hint: "Start each level with 5 hearts.",
    key: "extraHearts",
    label: "Extra hearts",
  },
  { hint: "Run the game at 80% speed.", key: "slow", label: "Slower game" },
  {
    hint: "Pits send you back without costing a heart.",
    key: "safePits",
    label: "Safe pits",
  },
  {
    hint: "No shake, no flicker, still backgrounds.",
    key: "reduceMotion",
    label: "Reduce motion",
  },
];

function OptionsCard({
  actions,
  backTo,
  settings,
}: Pick<MenusProps, "actions" | "settings"> & {
  /** Where Back goes: the title, or the pause menu mid-level. */
  backTo: Screen;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Options</h2>
        </CardTitle>
        <CardDescription className="text-xs">
          Hearts and pits apply from the next level you start.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {SETTING_ROWS.map((row) => {
          const id = `axe-trail-${row.key}`;
          return (
            <div
              className="flex items-center justify-between gap-4"
              key={row.key}
            >
              <div className="flex flex-col gap-1">
                <Label htmlFor={id}>{row.label}</Label>
                <span className="text-muted-foreground text-xs">
                  {row.hint}
                </span>
              </div>
              <Switch
                checked={settings[row.key]}
                id={id}
                onCheckedChange={(checked: boolean) =>
                  actions.setSettings((s) => ({ ...s, [row.key]: checked }))
                }
              />
            </div>
          );
        })}
        <Button onClick={() => actions.goTo(backTo)} variant="ghost">
          Back
        </Button>
      </CardContent>
    </Card>
  );
}

function IntroCard({
  actions,
  level,
  poster,
}: Pick<MenusProps, "actions" | "level" | "poster">) {
  return (
    <div className="flex flex-col gap-3">
      <ChapterIntro
        backgroundSrc={poster}
        // The posters are dark skies in every theme: light text reads on all.
        className="[&_h2]:text-white [&_p]:text-white"
        headingAs="h2"
        height="sm"
        subtitle={BIOME_TAGLINES[level.biome]}
        title={BIOME_NAMES[level.biome]}
      />
      <Button onClick={actions.play}>Start {level.id}</Button>
    </div>
  );
}

const RUNES_PER_LEVEL = 3;

/** After the last level: the fire is home. */
function EndingCard({
  actions,
  result,
  save,
}: Pick<MenusProps, "actions" | "save"> & { result: LevelResult }) {
  const runes = Object.values(save.best).reduce((n, b) => n + b.runes, 0);
  return (
    <div className="flex flex-col gap-3">
      <VictoryScreen
        battleReport={[
          { description: "Fallen", id: 1, title: "Rust Warden" },
          { description: "Burning again", id: 2, title: "Ember Totem" },
          {
            description: `${runes}/${LEVELS.length * RUNES_PER_LEVEL}`,
            id: 3,
            title: "Runestones, all levels",
          },
        ]}
        headingAs="h2"
        stats={[
          { id: 1, stats: formatTime(result.time), title: "Boss time" },
          { id: 2, stats: result.shards, title: "Shards" },
        ]}
      />
      <p className="bg-background px-3 py-2 text-center text-foreground text-xs">
        The clan's fire is home. Thanks for playing Axe Trail.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => actions.startLevel(0)}>Play again</Button>
        <Button onClick={() => actions.goTo("levels")} variant="outline">
          Levels
        </Button>
      </div>
    </div>
  );
}

function VictoryCard({
  actions,
  levelIndex,
  result,
  save,
}: Pick<MenusProps, "actions" | "levelIndex" | "save"> & {
  result: LevelResult;
}) {
  const hasNext = levelIndex < LEVELS.length - 1;
  if (!hasNext) {
    return <EndingCard actions={actions} result={result} save={save} />;
  }
  return (
    <div className="flex flex-col gap-3">
      <VictoryScreen
        headingAs="h2"
        stats={[
          { id: 1, stats: formatTime(result.time), title: "Time" },
          { id: 2, stats: result.shards, title: "Shards" },
          {
            id: 3,
            stats: `${result.runes}/${result.runesTotal}`,
            title: "Runes",
          },
        ]}
      />
      <div className="flex flex-wrap justify-center gap-3">
        {hasNext ? (
          <Button onClick={() => actions.startLevel(levelIndex + 1)}>
            Next level
          </Button>
        ) : null}
        <Button
          onClick={() => actions.startLevel(levelIndex)}
          variant="outline"
        >
          Replay
        </Button>
        <Button onClick={() => actions.goTo("levels")} variant="outline">
          Levels
        </Button>
      </div>
    </div>
  );
}

/** The card for the current screen; nothing while playing. */
export function Menus(props: MenusProps) {
  const { actions, levelIndex, result, screen } = props;
  switch (screen) {
    case "title":
      return <TitleCard {...props} />;
    case "levels":
      return <LevelsCard {...props} />;
    case "options":
      return <OptionsCard {...props} backTo="title" />;
    case "pauseOptions":
      return <OptionsCard {...props} backTo="paused" />;
    case "intro":
      return <IntroCard {...props} />;
    case "paused":
      return (
        <div className="flex flex-col gap-3">
          <PauseMenu
            onSelect={(item) => {
              if (item === "resume") {
                actions.play();
              } else if (item === "restart") {
                actions.startLevel(levelIndex);
              } else {
                actions.goTo("title");
              }
            }}
          />
          <Button
            onClick={() => actions.goTo("pauseOptions")}
            variant="outline"
          >
            Options
          </Button>
        </div>
      );
    case "gameover":
      return (
        <GameOver
          headingAs="h2"
          onSelect={(item) =>
            item === "retry" ? actions.retry() : actions.goTo("title")
          }
        />
      );
    case "won":
      return result ? <VictoryCard {...props} result={result} /> : null;
    default:
      return null;
  }
}
