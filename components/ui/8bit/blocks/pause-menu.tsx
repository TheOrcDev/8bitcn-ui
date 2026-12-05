"use client";

import { Pause, Power, RotateCcw } from "lucide-react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { gameMenu } from "@/components/ui/8bit/primitives/game-menu";
import {
  ChoiceGroup,
  useChoice,
} from "@/components/ui/8bit/primitives/game-menu-parts";

const menuItems = [
  { value: "resume", label: "RESUME", icon: Pause },
  { value: "restart", label: "RESTART", icon: RotateCcw },
  { value: "quit", label: "QUIT", icon: Power },
] as const;

export type PauseMenuItem = (typeof menuItems)[number]["value"];

export interface PauseMenuProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Called with the entry's value on every press (and an agent's `setValue`). */
  onSelect?: (item: PauseMenuItem) => void;
}

const choiceItems = menuItems.map(({ value, label }) => ({ value, label }));

export default function PauseMenu({
  className,
  onSelect,
  ...props
}: PauseMenuProps) {
  const { handle, press } = useChoice<PauseMenuItem>(gameMenu, {
    items: choiceItems,
    onSelect,
  });

  return (
    <Card className={cn(className)} {...props}>
      <CardHeader className="flex flex-col items-center justify-center gap-2">
        <CardTitle>Paused</CardTitle>
      </CardHeader>
      <CardContent>
        <ChoiceGroup
          aria-label="Pause Menu"
          className="flex flex-col gap-8"
          handle={handle}
        >
          {menuItems.map((item) => (
            <Button
              className="flex items-center gap-2"
              key={item.value}
              onClick={press(item.value)}
            >
              <item.icon aria-hidden="true" className="size-4" />
              <span>{item.label}</span>
            </Button>
          ))}
        </ChoiceGroup>
      </CardContent>
    </Card>
  );
}
