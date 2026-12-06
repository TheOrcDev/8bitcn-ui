"use client";

/**
 * 8bitcn mana-bar. Usage (the install printed it too):
 *
 * import ManaBar from "@/components/ui/8bit/mana-bar";
 *
 * <ManaBar value={mp} max={50} variant="retro" />
 *
 * - Default export, same props as HealthBar with a blue fill: value is clamped to 0..max (default 100), variant retro | default (smooth, when left out).
 * - Without onValueChange the bar follows value; with onValueChange(value, details) it is controlled. A h-* class in className sets the height. Role progressbar, aria-label "Mana".
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/mana-bar)
 */

import type { HudBarReason } from "@/components/ui/8bit/primitives/hud-bar";
import {
  HudBarBorder,
  HudBarFrame,
  HudBarTrack,
  hudHeightClass,
  hudTrackClassName,
  useHudBar,
} from "@/components/ui/8bit/primitives/hud-bar-parts";
import type { ChangeDetails } from "@ui-sdk/core";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

interface ManaBarProps
  extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  className?: string;
  /** Uncontrolled start, when `value` is left out. */
  defaultValue?: number;
  /** Percent at or under which the bar reads low and pulses. Defaults to 30. */
  lowThreshold?: number;
  /** Defaults to 100. */
  max?: number;
  /** Makes `value` controlled: damage and heals (also an agent's) ask here. */
  onValueChange?: (value: number, details: ChangeDetails<HudBarReason>) => void;
  /** @deprecated Ignored, as it always was. Kept so existing call sites compile. */
  props?: object;
  value?: number;
  variant?: "retro" | "default";
}

export default function ManaBar({
  className,
  variant,
  value,
  defaultValue,
  max,
  lowThreshold,
  onValueChange,
  props: _ignored,
  ...props
}: ManaBarProps) {
  const bar = useHudBar({
    value,
    defaultValue,
    max,
    lowThreshold,
    onValueChange,
  });

  return (
    <HudBarFrame className={cn("relative w-full", className)} handle={bar}>
      <HudBarTrack
        aria-label="Mana"
        {...props}
        className={cn(hudTrackClassName, hudHeightClass(className), "retro")}
        fillClassName="bg-blue-500"
        handle={bar}
        lowClassName="motion-safe:animate-pulse"
        variant={variant}
      />
      <HudBarBorder />
    </HudBarFrame>
  );
}
