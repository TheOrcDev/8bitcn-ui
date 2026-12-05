"use client";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { gameMenu } from "@/components/ui/8bit/primitives/game-menu";
import {
  ChoiceGroup,
  useChoice,
} from "@/components/ui/8bit/primitives/game-menu-parts";

const menuItems = [
  { value: "start-game", label: "START GAME" },
  { value: "options", label: "OPTIONS" },
  { value: "high-scores", label: "HIGH SCORES" },
  { value: "multiplayer", label: "MULTIPLAYER" },
  { value: "quit", label: "QUIT" },
] as const;

export type MainMenuItem = (typeof menuItems)[number]["value"];

export interface MainMenuProps
  extends Omit<React.ComponentProps<"div">, "onSelect"> {
  /** Called with the entry's value on every press (and an agent's `setValue`). */
  onSelect?: (item: MainMenuItem) => void;
}

export default function MainMenu({
  className,
  onSelect,
  ...props
}: MainMenuProps) {
  const { handle, press } = useChoice<MainMenuItem>(gameMenu, {
    items: menuItems,
    onSelect,
  });

  return (
    <Card className={cn(className)} {...props}>
      <CardHeader className="flex flex-col items-center justify-center gap-2">
        <CardTitle>Main Menu</CardTitle>
        <CardDescription>Retro 8-bit Quest</CardDescription>
      </CardHeader>
      <CardContent>
        <ChoiceGroup
          aria-label="Main Menu"
          className="flex flex-col gap-4"
          handle={handle}
        >
          {menuItems.map((item) => (
            <Button
              className="flex items-center gap-2"
              key={item.value}
              onClick={press(item.value)}
            >
              <span>{item.label}</span>
            </Button>
          ))}
        </ChoiceGroup>
      </CardContent>
    </Card>
  );
}
