"use client";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/8bit/button";
import { Card, CardContent } from "@/components/ui/8bit/card";
import { gameMenu } from "@/components/ui/8bit/primitives/game-menu";
import {
  ChoiceGroup,
  useChoice,
} from "@/components/ui/8bit/primitives/game-menu-parts";

const menuItems = [
  { value: "retry", label: "Retry" },
  { value: "exit", label: "Exit" },
] as const;

export type GameOverItem = (typeof menuItems)[number]["value"];

export interface GameOverProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  headingAs?: "h1" | "h2" | "h3";
  /** Called with "retry" or "exit" on every press (and an agent's `setValue`). */
  onSelect?: (item: GameOverItem) => void;
}

export default function GameOver({
  className,
  headingAs: Heading = "h1",
  onSelect,
  ...props
}: GameOverProps) {
  const { handle, press } = useChoice<GameOverItem>(gameMenu, {
    items: menuItems,
    onSelect,
  });

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="p-5">
        <CardContent className="grid p-0 md:grid-cols-2">
          <ChoiceGroup
            aria-label="Game Over"
            className="flex flex-col gap-5 px-5 py-15"
            handle={handle}
          >
            <div className="flex flex-col items-center text-center">
              <Heading className="text-xl font-bold">Game Over</Heading>
              <p className="text-balance text-xs text-muted-foreground">
                Continue?
              </p>
            </div>

            <Button className="flex items-center" onClick={press("retry")}>
              <svg
                width="50"
                height="50"
                viewBox="0 0 256 256"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                stroke="currentColor"
                strokeWidth="0.25"
                color=""
                className="size-6"
                aria-hidden="true"
              >
                <rect x="184" y="48" width="14" height="14" rx="1"></rect>
                <rect x="200" y="64" width="14" height="14" rx="1"></rect>
                <rect x="184" y="80" width="14" height="14" rx="1"></rect>
                <rect x="184" y="64" width="14" height="14" rx="1"></rect>
                <rect x="168" y="32" width="14" height="14" rx="1"></rect>
                <rect x="168" y="96" width="14" height="14" rx="1"></rect>
                <rect x="168" y="64" width="14" height="14" rx="1"></rect>
                <rect x="152" y="64" width="14" height="14" rx="1"></rect>
                <rect x="136" y="64" width="14" height="14" rx="1"></rect>
                <rect x="120" y="64" width="14" height="14" rx="1"></rect>
                <rect x="56" y="112" width="14" height="14" rx="1"></rect>
                <rect x="56" y="80" width="14" height="14" rx="1"></rect>
                <rect x="88" y="64" width="14" height="14" rx="1"></rect>
                <rect x="104" y="64" width="14" height="14" rx="1"></rect>
                <rect x="56" y="96" width="14" height="14" rx="1"></rect>
                <rect x="72" y="64" width="14" height="14" rx="1"></rect>
                <rect x="56" y="176" width="14" height="14" rx="1"></rect>
                <rect x="184" y="144" width="14" height="14" rx="1"></rect>
                <rect x="56" y="160" width="14" height="14" rx="1"></rect>
                <rect x="184" y="160" width="14" height="14" rx="1"></rect>
                <rect x="72" y="144" width="14" height="14" rx="1"></rect>
                <rect x="40" y="176" width="14" height="14" rx="1"></rect>
                <rect x="168" y="176" width="14" height="14" rx="1"></rect>
                <rect x="152" y="176" width="14" height="14" rx="1"></rect>
                <rect x="136" y="176" width="14" height="14" rx="1"></rect>
                <rect x="120" y="176" width="14" height="14" rx="1"></rect>
                <rect x="184" y="128" width="14" height="14" rx="1"></rect>
                <rect x="56" y="192" width="14" height="14" rx="1"></rect>
                <rect x="88" y="176" width="14" height="14" rx="1"></rect>
                <rect x="104" y="176" width="14" height="14" rx="1"></rect>
                <rect x="72" y="208" width="14" height="14" rx="1"></rect>
                <rect x="72" y="176" width="14" height="14" rx="1"></rect>
              </svg>
              <span>Retry</span>
            </Button>
            <Button className="flex items-center" onClick={press("exit")}>
              <svg
                width="50"
                height="50"
                viewBox="0 0 256 256"
                fill="currentColor"
                xmlns="http://www.w3.org/2000/svg"
                stroke="currentColor"
                strokeWidth="0.25"
                color=""
                className="size-6"
                aria-hidden="true"
              >
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 120 152)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 104 168)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 184 184)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 88 184)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 168 104)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 184 88)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 200 72)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 200 200)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 152 120)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 152 152)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 136 136)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 120 120)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 136 136)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 168 168)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 88 88)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 72 72)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 72 200)"
                ></rect>
                <rect
                  width="14"
                  height="14"
                  rx="1"
                  transform="matrix(0 -1 -1 0 104 104)"
                ></rect>
              </svg>
              <span>Exit</span>
            </Button>
          </ChoiceGroup>
          <div className="relative hidden bg-muted md:block">
            <img
              src="/images/8-bit-skull.webp"
              alt="Image"
              width={512}
              height={512}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale opacity-70"
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
