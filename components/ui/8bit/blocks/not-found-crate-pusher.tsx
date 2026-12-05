"use client";

import { createParts, usePart, usePrimitive } from "@ui-sdk/react/primitive";
import Link from "next/link";
import { type ComponentPropsWithoutRef, useId } from "react";

import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/8bit/card";
import { Kbd, KbdGroup } from "@/components/ui/8bit/kbd";
import { cratePusher } from "@/components/ui/8bit/primitives/crate-pusher";
import type { CratePusherState, PositionKey } from "@/lib/games/crate-pusher";
import { CRATE_PUSHER_LEVELS } from "@/lib/games/crate-pusher-levels";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const { Board: CratePusherBoardRegion } = createParts(cratePusher, {
  board: "fieldset",
  root: "section",
});

export interface NotFoundCratePusherProps
  extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  badge?: string;
  cta?: string;
  description?: string;
  headingAs?: "h1" | "h2" | "h3";
  href?: string;
  level?: readonly string[];
  seed?: number;
  title?: string;
}

interface CratePusherGameProps
  extends Omit<NotFoundCratePusherProps, "level"> {
  readonly level: readonly string[] | undefined;
}

interface BoardTileProps {
  readonly column: number;
  readonly row: number;
  readonly state: CratePusherState;
}

function createPositionKey(row: number, column: number): PositionKey {
  return `${row}:${column}`;
}

function getPuzzleDisplayMetadata(
  catalogMode: boolean,
  activeLevelIndex: number | null
): {
  readonly boardLabel: string;
  readonly difficultyLabel: string;
  readonly puzzleLabel: string;
} {
  if (!catalogMode) {
    return {
      boardLabel: "Crate Pusher custom game board",
      difficultyLabel: "CUSTOM",
      puzzleLabel: "PUZZLE CUSTOM",
    };
  }

  if (activeLevelIndex === null) {
    return {
      boardLabel: `Crate Pusher random puzzle preview, ${CRATE_PUSHER_LEVELS.length} routes available`,
      difficultyLabel: "RANDOM",
      puzzleLabel: `PUZZLES ${CRATE_PUSHER_LEVELS.length}`,
    };
  }

  const definition = CRATE_PUSHER_LEVELS[activeLevelIndex];
  const puzzleNumber = activeLevelIndex + 1;

  return {
    boardLabel: `Crate Pusher puzzle ${puzzleNumber} of ${CRATE_PUSHER_LEVELS.length}, ${definition?.difficulty} game board`,
    difficultyLabel: definition?.difficulty.toUpperCase() ?? "RANDOM",
    puzzleLabel: `PUZZLE ${puzzleNumber}/${CRATE_PUSHER_LEVELS.length}`,
  };
}

function getPhaseLabel(state: CratePusherState): string {
  switch (state.phase) {
    case "idle":
      return "IDLE";
    case "playing":
      return "PLAYING";
    case "won":
      return "WON";
    default:
      return "IDLE";
  }
}

function getTerminalStatus(state: CratePusherState): string {
  switch (state.phase) {
    case "idle":
      return "AWAITING SHIFT";
    case "playing":
      return "SHIFT ACTIVE";
    case "won":
      return "ROUTE RESTORED";
    default:
      return "AWAITING SHIFT";
  }
}

function countFilledPortals(state: CratePusherState): number {
  let filledPortals = 0;

  for (const portal of state.level.portals) {
    if (state.crates.has(portal)) {
      filledPortals += 1;
    }
  }

  return filledPortals;
}

function getBoardTileKind(
  isWall: boolean,
  isCrate: boolean,
  isPortal: boolean
): string {
  if (isWall) {
    return "wall";
  }

  if (isCrate && isPortal) {
    return "crate-on-portal";
  }

  if (isCrate) {
    return "crate";
  }

  if (isPortal) {
    return "portal";
  }

  return "floor";
}

function BoardTile({ column, row, state }: BoardTileProps) {
  const position = createPositionKey(row, column);
  const isWall = state.level.walls.has(position);
  const isPortal = state.level.portals.has(position);
  const isCrate = state.crates.has(position);
  const isPlayer = state.player === position;
  const tileKind = getBoardTileKind(isWall, isCrate, isPortal);

  return (
    <div
      className={cn(
        "relative aspect-square min-w-0 flex-1 overflow-hidden border border-background/30 bg-muted/60",
        isWall && "bg-foreground"
      )}
      data-player={isPlayer ? "true" : undefined}
      data-position={`${row + 1}:${column + 1}`}
      data-tile={tileKind}
    >
      {isWall && (
        <span className="absolute inset-1 border border-background/40 bg-background/15" />
      )}

      {isPortal && !isWall && (
        <>
          <span className="absolute inset-[18%] border-2 border-primary" />
          <span className="absolute inset-[36%] bg-primary" />
        </>
      )}

      {isCrate && !isWall && (
        <span
          className={cn(
            "absolute inset-[14%] border-2 border-foreground bg-secondary",
            isPortal && "outline-2 outline-primary outline-offset-1"
          )}
        >
          <span className="absolute inset-x-[18%] top-[18%] h-[12%] bg-foreground" />
          <span className="absolute inset-x-[18%] bottom-[18%] h-[12%] bg-foreground" />
          <span className="absolute inset-y-[18%] left-[18%] w-[12%] bg-foreground" />
          <span className="absolute inset-y-[18%] right-[18%] w-[12%] bg-foreground" />
        </span>
      )}

      {isPlayer && !isWall && !isCrate && (
        <span className="absolute inset-0">
          <span className="absolute top-[14%] left-[34%] size-[32%] border border-foreground bg-primary" />
          <span className="absolute top-[42%] left-[24%] h-[32%] w-[52%] border border-foreground bg-primary" />
          <span className="absolute bottom-[10%] left-[24%] h-[18%] w-[18%] bg-foreground" />
          <span className="absolute right-[24%] bottom-[10%] h-[18%] w-[18%] bg-foreground" />
          <span className="absolute top-[48%] left-[8%] h-[14%] w-[18%] bg-foreground" />
          <span className="absolute top-[48%] right-[8%] h-[14%] w-[18%] bg-foreground" />
        </span>
      )}
    </div>
  );
}

function CratePusherBoard({ state }: { readonly state: CratePusherState }) {
  return (
    <div
      aria-hidden="true"
      className="w-full border-2 border-foreground bg-muted"
    >
      {Array.from({ length: state.level.rows }, (_, row) => (
        <div className="flex w-full" key={createPositionKey(row, 0)}>
          {Array.from({ length: state.level.columns }, (__, column) => (
            <BoardTile
              column={column}
              key={createPositionKey(row, column)}
              row={row}
              state={state}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function CratePusherGame({
  badge = "ROUTE LOST",
  className,
  cta = "RETURN HOME",
  description,
  headingAs: Heading = "h1",
  href = "/",
  level,
  seed,
  title = "404: CRATE RESCUE",
  ...sectionProps
}: CratePusherGameProps) {
  const game = usePrimitive(cratePusher, { level, seed });
  const componentId = useId();
  const headingId = `${componentId}-heading`;
  const instructionsId = `${componentId}-instructions`;
  const catalogMode = level === undefined;
  const resolvedDescription =
    description ??
    (catalogMode
      ? "Push every lost crate onto a portal across 20 randomized routes, or return home now."
      : "Push every lost crate onto a portal, or return home now.");

  return usePart(
    game,
    "root",
    {},
    {
      ...sectionProps,
      "aria-labelledby": headingId,
      className: cn(
        "retro w-full bg-background px-4 py-12 text-foreground sm:px-6 sm:py-16",
        className
      ),
      children: ({ game: state, puzzle }) => {
        const filledPortals = countFilledPortals(state);
        const movementIsActive = state.phase === "playing";
        const { boardLabel, difficultyLabel, puzzleLabel } =
          getPuzzleDisplayMetadata(
            catalogMode,
            puzzle === null ? null : puzzle - 1
          );

        return (
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-8">
            <header className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-5">
                <Badge>{badge}</Badge>
                <Button asChild variant="outline">
                  <Link href={href}>{cta}</Link>
                </Button>
              </div>

              <div className="space-y-3">
                <p aria-hidden="true" className="font-bold text-6xl sm:text-8xl">
                  404
                </p>
                <Heading className="font-bold text-2xl sm:text-4xl" id={headingId}>
                  {title}
                </Heading>
                <p className="max-w-2xl text-muted-foreground text-xs">
                  {resolvedDescription}
                </p>
              </div>
            </header>

            <Card className="w-full">
              <CardHeader className="gap-4">
                <div className="flex flex-wrap gap-3">
                  <Badge variant="secondary">MOVES {state.moves}</Badge>
                  <Badge variant="secondary">PUSHES {state.pushes}</Badge>
                  <Badge variant="secondary">
                    PORTALS {filledPortals}/{state.level.portals.size}
                  </Badge>
                  <Badge variant="secondary">{puzzleLabel}</Badge>
                  <Badge variant="outline">LEVEL {difficultyLabel}</Badge>
                  <Badge variant="outline">PHASE {getPhaseLabel(state)}</Badge>
                </div>
              </CardHeader>

              <CardContent className="flex flex-col gap-5">
                <CratePusherBoardRegion
                  aria-describedby={instructionsId}
                  aria-label={boardLabel}
                  className="mx-auto w-full min-w-0 max-w-2xl border-0 p-0 outline-none focus-visible:ring-4 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                >
                  <CratePusherBoard state={state} />
                </CratePusherBoardRegion>

                <p className="text-muted-foreground text-xs" id={instructionsId}>
                  Start the shift, then use Arrow keys or WASD to move. Push every
                  crate onto a portal. Press U to undo or R to restart. Random
                  routes can be skipped without losing the rest of the queue.
                </p>

                <div className="hidden flex-wrap items-center gap-4 md:flex">
                  <KbdGroup>
                    <Kbd>ARROWS</Kbd>
                    <span className="text-muted-foreground text-xs">OR</span>
                    <Kbd>WASD</Kbd>
                    <span className="text-muted-foreground text-xs">MOVE</span>
                  </KbdGroup>
                  <KbdGroup>
                    <Kbd>U</Kbd>
                    <span className="text-muted-foreground text-xs">UNDO</span>
                  </KbdGroup>
                  <KbdGroup>
                    <Kbd>R</Kbd>
                    <span className="text-muted-foreground text-xs">RESTART</span>
                  </KbdGroup>
                </div>

                <fieldset
                  aria-label="Movement controls"
                  className="mx-auto grid w-full max-w-64 grid-cols-3 gap-3 border-0 p-0"
                >
                  <Button
                    aria-label="Move up"
                    className="col-start-2 min-h-11"
                    disabled={!movementIsActive}
                    onClick={() => game.api.press("up")}
                    type="button"
                  >
                    UP
                  </Button>
                  <Button
                    aria-label="Move left"
                    className="col-start-1 min-h-11"
                    disabled={!movementIsActive}
                    onClick={() => game.api.press("left")}
                    type="button"
                  >
                    LEFT
                  </Button>
                  <Button
                    aria-label="Move down"
                    className="min-h-11"
                    disabled={!movementIsActive}
                    onClick={() => game.api.press("down")}
                    type="button"
                  >
                    DOWN
                  </Button>
                  <Button
                    aria-label="Move right"
                    className="min-h-11"
                    disabled={!movementIsActive}
                    onClick={() => game.api.press("right")}
                    type="button"
                  >
                    RIGHT
                  </Button>
                </fieldset>

                <div className="border-2 border-foreground bg-muted p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-xs">ROUTE TERMINAL</span>
                    <span className="text-primary text-xs">
                      {getTerminalStatus(state)}
                    </span>
                  </div>
                  <p
                    aria-atomic="true"
                    aria-live="polite"
                    className="mt-2 text-muted-foreground text-xs"
                    role="status"
                  >
                    {state.announcement}
                  </p>
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap gap-4">
                {state.phase === "idle" && (
                  <Button onClick={() => game.api.start()} type="button">
                    START SHIFT
                  </Button>
                )}

                {state.phase === "playing" && (
                  <>
                    <Button
                      disabled={state.history.length === 0}
                      onClick={() => game.api.undo()}
                      type="button"
                      variant="secondary"
                    >
                      UNDO
                    </Button>
                    <Button onClick={() => game.api.reset()} type="button" variant="outline">
                      RESTART
                    </Button>
                    {catalogMode && (
                      <Button
                        onClick={() => game.api.skip()}
                        type="button"
                        variant="outline"
                      >
                        SKIP PUZZLE
                      </Button>
                    )}
                  </>
                )}

                {state.phase === "won" && (
                  <>
                    <Button
                      disabled={state.history.length === 0}
                      onClick={() => game.api.undo()}
                      type="button"
                      variant="secondary"
                    >
                      UNDO
                    </Button>
                    {catalogMode && (
                      <Button onClick={() => game.api.skip()} type="button">
                        NEXT RANDOM PUZZLE
                      </Button>
                    )}
                    <Button
                      onClick={() => game.api.reset()}
                      type="button"
                      variant={catalogMode ? "outline" : "default"}
                    >
                      PLAY AGAIN
                    </Button>
                    <Button asChild variant="outline">
                      <Link href={href}>{cta}</Link>
                    </Button>
                  </>
                )}
              </CardFooter>
            </Card>
          </div>
        );
      },
    },
    "section"
  );
}

export function NotFoundCratePusher({
  level,
  seed,
  ...props
}: NotFoundCratePusherProps) {
  const levelSignature = level?.join("\n") ?? null;
  const componentKey =
    levelSignature === null
      ? `catalog:${seed ?? "random"}`
      : `custom:${levelSignature}`;

  return (
    <CratePusherGame
      key={componentKey}
      level={levelSignature === null ? undefined : levelSignature.split("\n")}
      seed={seed}
      {...props}
    />
  );
}

export default NotFoundCratePusher;
