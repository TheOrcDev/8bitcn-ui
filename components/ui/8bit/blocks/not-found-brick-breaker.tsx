"use client";

import { createParts, usePart, usePrimitive } from "@ui-sdk/react/primitive";
import Link from "next/link";
import { useId } from "react";

import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/8bit/card";
import { Kbd, KbdGroup } from "@/components/ui/8bit/kbd";
import {
  BRICK_BREAKER_ACTION_LABELS,
  BRICK_BREAKER_STATUS_LABELS,
  brickBreaker,
} from "@/components/ui/8bit/primitives/brick-breaker";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const { Canvas: BrickBreakerCanvas, Playfield: BrickBreakerPlayfield } =
  createParts(brickBreaker, {
    canvas: "canvas",
    playfield: "button",
    root: "section",
  });

export interface NotFoundBrickBreakerProps
  extends Omit<React.ComponentPropsWithoutRef<"section">, "children"> {
  badge?: string;
  cta?: string;
  description?: string;
  headingAs?: "h1" | "h2" | "h3";
  href?: string;
  /** Seeds the launch angles, so the same inputs replay the same game. */
  seed?: number;
  /** Advances only through the `step` action, never the animation loop. For CI. */
  stepMode?: boolean;
  title?: string;
}

export function NotFoundBrickBreaker({
  badge = "LOST ROUTE",
  className,
  cta = "RETURN HOME",
  description = "The route is gone. Clear the 404 wall or return home.",
  headingAs: Heading = "h1",
  href = "/",
  seed,
  stepMode,
  title = "BREAK OUT OF HERE",
  ...sectionProps
}: NotFoundBrickBreakerProps) {
  const headingId = useId();
  const instructionsId = useId();
  const game = usePrimitive(brickBreaker, { seed, stepMode });

  return usePart(
    game,
    "root",
    {},
    {
      ...sectionProps,
      "aria-labelledby": headingId,
      className: cn(
        "retro flex w-full items-center justify-center bg-background px-4 py-10 text-foreground",
        className
      ),
      children: (hud) => (
        <div className="mx-auto grid w-full max-w-3xl gap-5">
          <header className="grid justify-items-center gap-3 text-center">
            <Badge variant="secondary">{badge}</Badge>
            <Heading className="grid gap-3 font-bold" id={headingId}>
              <span className="text-sm tracking-[0.2em]">ERROR 404</span>
              <span className="text-2xl tracking-tight sm:text-4xl">
                {title}
              </span>
            </Heading>
            <p className="max-w-xl text-muted-foreground text-xs">
              {description}
            </p>
          </header>

          <Card className="w-full">
            <CardHeader className="gap-3 p-4">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
                <Badge variant="outline">
                  SCORE {hud.score.toString().padStart(3, "0")}
                </Badge>
                <Badge variant="outline">LIVES {hud.lives}</Badge>
                <Badge variant="outline">
                  {BRICK_BREAKER_STATUS_LABELS[hud.status]}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="grid gap-4 px-4 pb-4">
              <BrickBreakerPlayfield
                aria-describedby={instructionsId}
                aria-label="Brick Breaker playfield"
                className="pixelated block aspect-[3/2] w-full min-w-0 touch-none appearance-none overflow-hidden border-4 border-foreground bg-background p-0 text-left outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
                data-testid="brick-breaker-playfield"
              >
                <span aria-hidden="true" className="contents">
                  <BrickBreakerCanvas className="pixelated h-full w-full">
                    Brick Breaker game. Clear the 404 wall or use the Return
                    Home link.
                  </BrickBreakerCanvas>
                </span>
              </BrickBreakerPlayfield>

              <div
                className="grid justify-items-center gap-2 text-center"
                id={instructionsId}
              >
                <p className="text-muted-foreground text-xs">
                  Touch and drag on the playfield to move the paddle. Your
                  first touch starts and launches the ball.
                </p>
                <KbdGroup className="hidden flex-wrap justify-center sm:inline-flex">
                  <Kbd>LEFT</Kbd>
                  <Kbd>A</Kbd>
                  <span className="text-xs">MOVE</span>
                  <Kbd>RIGHT</Kbd>
                  <Kbd>D</Kbd>
                  <span className="text-xs">MOVE</span>
                  <Kbd>SPACE</Kbd>
                  <span className="text-xs">LAUNCH</span>
                  <Kbd>P</Kbd>
                  <span className="text-xs">PAUSE</span>
                </KbdGroup>
              </div>
            </CardContent>

            <CardFooter className="grid grid-cols-2 gap-3 px-4 pb-5 sm:flex sm:justify-center sm:gap-4">
              <Button
                className="min-h-11 w-full motion-reduce:transition-none sm:w-auto sm:min-w-32"
                onClick={(event) => game.api.primary(event.nativeEvent)}
                type="button"
              >
                {BRICK_BREAKER_ACTION_LABELS[hud.status]}
              </Button>
              <Button
                asChild
                className="min-h-11 w-full motion-reduce:transition-none sm:w-auto"
                variant="secondary"
              >
                <Link href={href}>{cta}</Link>
              </Button>
            </CardFooter>
          </Card>

          <p aria-atomic="true" aria-live="polite" className="sr-only">
            {hud.announcement}
          </p>
        </div>
      ),
    },
    "section"
  );
}

export default NotFoundBrickBreaker;
