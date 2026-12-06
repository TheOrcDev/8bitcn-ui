"use client";

/**
 * 8bitcn enemy-health-display. Usage (the install printed it too):
 *
 * import EnemyHealthDisplay from "@/components/ui/8bit/enemy-health-display";
 *
 * <EnemyHealthDisplay enemyName="Goblin King" level={12} currentHealth={850} maxHealth={1000} />
 *
 * - Default export. enemyName, currentHealth and maxHealth are required. Without onHealthChange, currentHealth is a reading the display follows when it changes.
 * - Pass onHealthChange(health, details) to control it. showLevel, showHealthText, healthBarVariant (retro | default), size (sm | md | lg), textColor (red, orange, yellow, green, blue, purple).
 * - healthBarColor is ignored: the bar is always red. The bar is a progressbar; HP at 0 marks the name as defeated.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/enemy-health-display)
 */

import type { ChangeDetails } from "@ui-sdk/core";
import {
  type PartProps,
  usePart,
  usePrimitive,
} from "@ui-sdk/react/primitive";
import { type VariantProps, cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

import {
  type EnemyHealthPartState,
  enemyHealthDisplay,
} from "@/components/ui/8bit/primitives/enemy-health-display";
import type { HudBarReason } from "@/components/ui/8bit/primitives/hud-bar";
import {
  HudBarBorder,
  HudRetroSegments,
  hudIndicatorClassName,
  hudIndicatorStyle,
  hudTrackClassName,
} from "@/components/ui/8bit/primitives/hud-bar-parts";

import "@/components/ui/8bit/styles/retro.css";

export const enemyHealthDisplayVariants = cva("", {
  variants: {
    variant: {
      default: "",
      retro: "retro",
    },
    size: {
      sm: "text-xs",
      md: "text-sm",
      lg: "text-base",
    },
    textColor: {
      red: "text-red-500",
      orange: "text-orange-500",
      yellow: "text-yellow-500",
      green: "text-green-500",
      blue: "text-blue-500",
      purple: "text-purple-500",
    },
  },
  defaultVariants: {
    variant: "retro",
    size: "md",
    textColor: "red",
  },
});

export interface EnemyHealthDisplayProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof enemyHealthDisplayVariants> {
  enemyName: string;
  level?: number;
  currentHealth: number;
  maxHealth: number;
  /** Makes `currentHealth` controlled: damage and heals (also an agent's) ask here. */
  onHealthChange?: (
    health: number,
    details: ChangeDetails<HudBarReason>
  ) => void;
  /** Percent at or under which the display reads low (`data-low`). Defaults to 30. */
  lowThreshold?: number;
  showLevel?: boolean;
  showHealthText?: boolean;
  healthBarVariant?: "retro" | "default";
  /** Not applied: the bar has always rendered red. Kept so call sites compile. */
  healthBarColor?: string;
  enemyNameColor?: string;
}

// The bar has always been red: `healthBarColor` never reached it.
const HEALTH_FILL = "bg-red-500";

export default function EnemyHealthDisplay({
  className,
  variant,
  size,
  textColor,
  enemyName,
  level,
  currentHealth,
  maxHealth,
  onHealthChange,
  lowThreshold,
  showLevel = true,
  showHealthText = true,
  healthBarVariant = "retro",
  healthBarColor: _healthBarColor = HEALTH_FILL,
  enemyNameColor = "text-foreground",
  // Children were never rendered (the markup below replaced them); still not.
  children: _children,
  ...props
}: EnemyHealthDisplayProps) {
  const controlled = onHealthChange !== undefined;
  const enemy = usePrimitive(enemyHealthDisplay, {
    name: enemyName,
    level,
    max: maxHealth,
    value: controlled ? currentHealth : undefined,
    reading: controlled ? undefined : currentHealth,
    lowThreshold,
    onValueChange: onHealthChange,
  });

  const name = usePart(
    enemy,
    "label",
    {},
    {
      className: cn("font-bold data-defeated:line-through", enemyNameColor),
      children: enemyName,
    },
    "span"
  );
  const levelText = usePart(
    enemy,
    "level",
    {},
    {
      className: "text-muted-foreground",
      children: (state: EnemyHealthPartState) => `Lv.${state.level}`,
    },
    "span"
  );
  const healthText = usePart(
    enemy,
    "health",
    {},
    {
      className: "text-muted-foreground text-[9px]",
      children: (state: EnemyHealthPartState) => `${state.value}/${state.max}`,
    },
    "span"
  );
  const indicator = usePart(
    enemy,
    "indicator",
    {},
    {
      className: hudIndicatorClassName(healthBarVariant, HEALTH_FILL),
      style: (state: EnemyHealthPartState) =>
        hudIndicatorStyle(healthBarVariant, state.percent),
      children: (state: EnemyHealthPartState) =>
        healthBarVariant === "retro" ? (
          <HudRetroSegments fillClassName={HEALTH_FILL} percent={state.percent} />
        ) : null,
    },
    "div"
  );
  const bar = usePart(
    enemy,
    "bar",
    {},
    {
      className: cn(hudTrackClassName, "h-2", "retro"),
      children: indicator,
    },
    "div"
  );

  const showsLevel = showLevel && Boolean(level);

  return usePart(
    enemy,
    "root",
    {},
    {
      ...(props as PartProps<"div", EnemyHealthPartState>),
      className: cn(
        "relative w-full space-y-2 data-defeated:opacity-60",
        enemyHealthDisplayVariants({ variant, size, textColor }),
        className
      ),
      children: (state: EnemyHealthPartState) => (
        <>
          {/* Enemy Name and Level */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {name}
              {showsLevel ? levelText : null}
            </div>
            {showHealthText ? healthText : null}
          </div>

          {/* Health Bar Container */}
          <div className="relative">
            <div className="relative w-full w-full">
              {bar}
              <HudBarBorder />
            </div>

            {/* Health percentage overlay for retro variant */}
            {healthBarVariant === "retro" ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xs font-bold text-white drop-shadow-lg bg-black/50 px-1">
                  {Math.round(state.percent)}%
                </span>
              </div>
            ) : null}
          </div>
        </>
      ),
    },
    "div"
  );
}
