"use client";

/**
 * React parts for the hud-bar primitive, shared by HealthBar, ManaBar, XpBar
 * and EnemyHealthDisplay. They render the same 8-bit markup the Radix-based
 * Progress did: a track, a smooth or 20-segment "retro" fill, and the pixel
 * border. `useHudBar` + `HudBarTrack` + `HudBarBorder` build a bar;
 * `hudFill*` render a fill for another primitive's indicator slot.
 */
import type { CSSProperties, ReactNode } from "react";
import {
  type PartProps,
  type PrimitiveHandle,
  usePart,
  usePrimitive,
} from "@ui-sdk/react/primitive";

import { cn } from "@/lib/utils";

import {
  type HudBarOptions,
  type HudReading,
  hudBar,
} from "@/components/ui/8bit/primitives/hud-bar";

export type HudBarVariant = "retro" | "default";

const HEIGHT_CLASS = /h-(\d+|\[.*?\])/;
const RETRO_SEGMENTS = 20;
const SEGMENT_KEYS = Array.from(
  { length: RETRO_SEGMENTS },
  (_, index) => `segment-${index}`
);

/** The height class in `className` (like `h-4`), or `h-2`, for the track. */
export function hudHeightClass(className?: string) {
  return className?.match(HEIGHT_CLASS)?.[0] ?? "h-2";
}

export const hudTrackClassName = "bg-primary/20 relative w-full overflow-hidden";

export function hudIndicatorClassName(
  variant: HudBarVariant | null | undefined,
  fillClassName: string
) {
  return cn(
    "h-full transition-all",
    variant === "retro" ? "flex w-full" : "w-full flex-1",
    variant !== "retro" && fillClassName
  );
}

export function hudIndicatorStyle(
  variant: HudBarVariant | null | undefined,
  percent: number
): CSSProperties | undefined {
  return variant === "retro"
    ? undefined
    : { transform: `translateX(-${100 - percent}%)` };
}

/** The retro variant's 20 segments, filled up to `percent`. */
export function HudRetroSegments({
  percent,
  fillClassName,
}: {
  percent: number;
  fillClassName: string;
}) {
  const filled = Math.round((percent / 100) * RETRO_SEGMENTS);
  return (
    <div className="flex w-full">
      {SEGMENT_KEYS.map((key, index) => (
        <div
          className={cn(
            "flex-1 h-full mx-[1px]",
            index < filled ? fillClassName : "bg-transparent"
          )}
          key={key}
        />
      ))}
    </div>
  );
}

/** The 4px pixel border drawn around a bar. */
export function HudBarBorder() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 border-y-4 -my-1 border-foreground dark:border-ring pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-4 -mx-1 border-foreground dark:border-ring pointer-events-none"
      />
    </>
  );
}

export type HudBarHandle = PrimitiveHandle<typeof hudBar>;

/**
 * Creates a hud-bar instance from a wrapper's props. `value` without
 * `onValueChange` is a reading the bar follows; with it, the bar is controlled.
 */
export function useHudBar({
  value,
  defaultValue,
  max,
  lowThreshold,
  onValueChange,
}: HudBarOptions): HudBarHandle {
  const controlled = onValueChange !== undefined && value !== undefined;
  return usePrimitive(hudBar, {
    value: controlled ? value : undefined,
    reading: controlled ? undefined : value,
    defaultValue,
    max,
    lowThreshold,
    onValueChange,
  });
}

export type HudBarFrameProps = PartProps<"div", HudReading>;

/** The outer element. Its `children` and `className` may read the state. */
export function HudBarFrame({
  handle,
  ...props
}: HudBarFrameProps & { handle: HudBarHandle }) {
  return usePart(handle, "frame", {}, props, "div");
}

export interface HudBarTrackProps
  extends Omit<PartProps<"div", HudReading>, "children"> {
  fillClassName: string;
  handle: HudBarHandle;
  /** Classes the fill gets while the bar is low, like a pulse. */
  lowClassName?: string;
  variant?: HudBarVariant | null;
}

/** The progressbar and its fill. Spread `aria-label` and other props here. */
export function HudBarTrack({
  handle,
  variant,
  fillClassName,
  lowClassName,
  ...props
}: HudBarTrackProps) {
  const indicator = usePart(
    handle,
    "indicator",
    {},
    {
      className: (state: HudReading) =>
        cn(
          hudIndicatorClassName(variant, fillClassName),
          state.low && lowClassName
        ),
      style: (state: HudReading) => hudIndicatorStyle(variant, state.percent),
      children: (state: HudReading): ReactNode =>
        variant === "retro" ? (
          <HudRetroSegments
            fillClassName={fillClassName}
            percent={state.percent}
          />
        ) : null,
    },
    "div"
  );

  return usePart(
    handle,
    "root",
    {},
    { ...props, children: indicator } as PartProps<"div", HudReading>,
    "div"
  );
}
