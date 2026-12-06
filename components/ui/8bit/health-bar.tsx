"use client";

/**
 * 8bitcn health-bar. Usage (the install printed it too):
 *
 * import HealthBar from "@/components/ui/8bit/health-bar";
 *
 * <HealthBar value={hp} max={100} variant="retro" />
 *
 * - Default export. value is clamped to 0..max (max defaults to 100). variant: retro (20 segments) | default (smooth fill, used when left out).
 * - Without onValueChange the bar follows value; with onValueChange(value, details) it is controlled. defaultValue starts it uncontrolled.
 * - Pulses at lowThreshold percent or under (default 30). A h-* class in className sets the height (default h-2). Role progressbar, aria-label "Health".
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/health-bar)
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

interface HealthBarProps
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

export default function HealthBar({
  className,
  variant,
  value,
  defaultValue,
  max,
  lowThreshold,
  onValueChange,
  props: _ignored,
  ...props
}: HealthBarProps) {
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
        aria-label="Health"
        {...props}
        className={cn(hudTrackClassName, hudHeightClass(className), "retro")}
        fillClassName="bg-red-500"
        handle={bar}
        lowClassName="motion-safe:animate-pulse"
        variant={variant}
      />
      <HudBarBorder />
    </HudBarFrame>
  );
}
