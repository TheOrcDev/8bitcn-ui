"use client";

/**
 * 8bitcn progress. Usage (the install printed it too):
 *
 * import { Progress } from "@/components/ui/8bit/progress";
 *
 * <Progress value={60} variant="retro" />
 *
 * - value from min (0) to max (100); null or no value shows an empty indeterminate bar. variant: default (smooth) | retro (20 squares). progressBg sets the fill class, e.g. "bg-green-500".
 * - A h-* class in className sets the height (default h-2).
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/progress)
 */

import { Progress as UiProgress, ProgressIndicator } from "@ui-sdk/react/progress";
import { type VariantProps, cva } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const progressVariants = cva("", {
  variants: {
    variant: {
      default: "",
      retro: "retro",
    },
    font: {
      normal: "",
      retro: "retro",
    },
  },
  defaultVariants: {
    font: "retro",
  },
});

const HEIGHT_CLASS = /h-(\d+|\[.*?\])/;
const RETRO_SQUARES = 20;
const SQUARE_KEYS = Array.from(
  { length: RETRO_SQUARES },
  (_, index) => `square-${index}`
);

type UiProgressProps = ComponentProps<typeof UiProgress>;

export interface BitProgressProps
  extends Omit<
      UiProgressProps,
      "children" | "className" | "getValueLabel" | "value"
    >,
    VariantProps<typeof progressVariants> {
  className?: string;
  font?: VariantProps<typeof progressVariants>["font"];
  /**
   * Radix-era signature: `(value, max) => text`. Mapped onto UI SDK's
   * `getValueLabel(value, details)`.
   */
  getValueLabel?: (value: number, max: number) => string;
  progressBg?: string;
  /** `null` or leaving it out shows an empty, indeterminate bar. */
  value?: number | null;
}

/** Where `value` sits between `min` and `max`, from 0 to 100. */
function percentOf(value: number | null | undefined, min = 0, max = 100) {
  if (value === null || value === undefined || max <= min) {
    return 0;
  }
  return Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
}

function RetroSquares({
  filled,
  progressBg,
}: {
  filled: number;
  progressBg?: string;
}) {
  return (
    <div
      className="flex h-full w-full"
      data-slot="progress-indicator"
      data-variant="retro"
    >
      {SQUARE_KEYS.map((key, index) => (
        <div
          className={cn(
            "mx-[1px] h-full flex-1",
            index < filled ? progressBg || "bg-primary" : "bg-transparent"
          )}
          key={key}
        />
      ))}
    </div>
  );
}

function Progress({
  className,
  font,
  variant,
  value,
  progressBg,
  getValueLabel,
  min,
  max,
  ...props
}: BitProgressProps) {
  // Extract height from className if present
  const heightMatch = className?.match(HEIGHT_CLASS);
  const heightClass = heightMatch ? heightMatch[0] : "h-2";
  const filledSquares = Math.round(
    (percentOf(value, min, max) / 100) * RETRO_SQUARES
  );

  return (
    <div className={cn("relative w-full", className)}>
      <UiProgress
        {...props}
        className={cn(
          "bg-primary/20 relative w-full overflow-hidden",
          heightClass,
          font !== "normal" && "retro"
        )}
        getValueLabel={
          getValueLabel
            ? (current, details) => getValueLabel(current ?? 0, details.max)
            : undefined
        }
        max={max}
        min={min}
        value={value ?? null}
      >
        {variant === "retro" ? (
          <RetroSquares filled={filledSquares} progressBg={progressBg} />
        ) : (
          <ProgressIndicator
            className={cn(
              "h-full transition-all data-indeterminate:w-0",
              progressBg || "bg-primary"
            )}
          />
        )}
      </UiProgress>

      <div
        aria-hidden="true"
        className="absolute inset-0 border-y-4 -my-1 border-foreground dark:border-ring pointer-events-none"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-4 -mx-1 border-foreground dark:border-ring pointer-events-none"
      />
    </div>
  );
}

export { Progress };
