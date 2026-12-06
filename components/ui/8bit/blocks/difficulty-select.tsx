"use client";

import type * as React from "react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { difficultySelect } from "@/components/ui/8bit/primitives/difficulty-select";
import {
  ChoiceGroup,
  useChoice,
} from "@/components/ui/8bit/primitives/game-menu-parts";

export type Difficulty = "easy" | "normal" | "hard";

const difficulties = [
  { value: "easy", label: "EASY" },
  { value: "normal", label: "NORMAL" },
  { value: "hard", label: "HARD" },
] as const satisfies readonly { value: Difficulty; label: string }[];

export interface DifficultySelectProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  value?: Difficulty;
  defaultValue?: Difficulty;
  /** Called on every press, also of the selected difficulty, and on an agent's `setValue`. */
  onChange?: (value: Difficulty) => void;
  title?: string;
  description?: string;
  vertical?: boolean;
}

export default function DifficultySelect({
  className,
  value,
  defaultValue = "normal",
  onChange,
  title = "Select Difficulty",
  description,
  vertical = true,
  ...props
}: DifficultySelectProps) {
  const { handle, press } = useChoice<Difficulty>(difficultySelect, {
    items: difficulties,
    value,
    defaultValue: value === undefined ? defaultValue : undefined,
    onSelect: onChange,
  });

  return (
    <Card className={cn(className)} {...props}>
      <CardHeader className="flex flex-col items-center justify-center gap-4">
        <CardTitle>{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>
        <ChoiceGroup
          aria-label={title}
          className={cn("gap-4", vertical ? "flex flex-col" : "flex flex-row")}
          handle={handle}
        >
          {({ value: selected }) =>
            difficulties.map((difficulty) => (
              <Button
                aria-pressed={selected === difficulty.value}
                className="flex items-center justify-center"
                key={difficulty.value}
                onClick={press(difficulty.value)}
                variant={selected === difficulty.value ? "default" : "secondary"}
              >
                {difficulty.label}
              </Button>
            ))
          }
        </ChoiceGroup>
      </CardContent>
    </Card>
  );
}
