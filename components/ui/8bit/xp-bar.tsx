"use client";

/**
 * 8bitcn xp-bar. Usage (the install printed it too):
 *
 * import XpBar from "@/components/ui/8bit/xp-bar";
 *
 * <XpBar value={xp} max={1000} variant="retro" levelUpMessage="LEVEL UP!" />
 *
 * - Default export. value is clamped to 0..max (default 100) and the bar shows levelUpMessage (default "LEVEL UP!") and pulses when full. variant: retro | default (smooth, when left out).
 * - Without onValueChange the bar follows value; with onValueChange(value, details) it is controlled. The track is always h-2; className sizes the outer box. Role progressbar, aria-label "XP".
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/xp-bar)
 */

import type { HudBarReason } from "@/components/ui/8bit/primitives/hud-bar";
import {
  HudBarBorder,
  HudBarFrame,
  HudBarTrack,
  hudTrackClassName,
  useHudBar,
} from "@/components/ui/8bit/primitives/hud-bar-parts";
import type { ChangeDetails } from "@ui-sdk/core";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

interface XpBarProps extends Omit<React.ComponentProps<"div">, "defaultValue"> {
  className?: string;
  /** Uncontrolled start, when `value` is left out. */
  defaultValue?: number;
  levelUpMessage?: string;
  /** Percent at or under which the bar reads low (`data-low`). Defaults to 30. */
  lowThreshold?: number;
  /** Defaults to 100. */
  max?: number;
  /** Makes `value` controlled: changes (also an agent's) ask here. */
  onValueChange?: (value: number, details: ChangeDetails<HudBarReason>) => void;
  /** @deprecated Ignored, as it always was. Kept so existing call sites compile. */
  props?: object;
  value?: number;
  variant?: "retro" | "default";
}

export default function XpBar({
  className,
  variant,
  value,
  defaultValue,
  max,
  lowThreshold,
  onValueChange,
  levelUpMessage = "LEVEL UP!",
  props: _ignored,
  ...props
}: XpBarProps) {
  const bar = useHudBar({
    value,
    defaultValue,
    max,
    lowThreshold,
    onValueChange,
  });

  // The track's height stays h-2, as before: `className` sizes the outer box.
  const track = (
    <HudBarTrack
      aria-label="XP"
      {...props}
      className={cn(hudTrackClassName, "h-2", "retro")}
      fillClassName="bg-yellow-500"
      handle={bar}
      variant={variant}
    />
  );

  return (
    <HudBarFrame className={cn("relative", className)} handle={bar}>
      {(state) => (
        <>
          <div className={cn("relative w-full", state.full && "animate-pulse")}>
            {track}
            <HudBarBorder />
          </div>
          {state.full ? (
            <div
              className={cn(
                "retro",
                "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2",
                "text-[0.625rem] text-black",
                "pointer-events-none whitespace-nowrap z-10",
                "drop-shadow-[1px_1px_0_#fff] [text-shadow:1px_1px_0_#fff,-1px_-1px_0_#fff,1px_-1px_0_#fff,-1px_1px_0_#fff]",
                "animate-[blink_0.5s_step-end_infinite]"
              )}
            >
              {levelUpMessage}
            </div>
          ) : null}
          <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
        </>
      )}
    </HudBarFrame>
  );
}
