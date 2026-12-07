"use client";
import {
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  Slider as UiSlider,
} from "@ui-sdk/react/slider";
import type * as React from "react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type SliderValue = number | number[];

/** Radix sliders take `[75]`; a one-thumb UI SDK slider takes `75`. */
function toSliderValue(value: SliderValue | undefined) {
  return Array.isArray(value) && value.length === 1 ? value[0] : value;
}

/** Hands a UI SDK value back in the shape the caller used (array or number). */
function fromSliderValue(value: SliderValue, asArray: boolean): SliderValue {
  return asArray && !Array.isArray(value) ? [value] : value;
}

type UiSliderProps = React.ComponentProps<typeof UiSlider>;

export interface BitSliderProps<V extends SliderValue = SliderValue>
  extends Omit<
    UiSliderProps,
    "className" | "defaultValue" | "onValueChange" | "onValueCommit" | "value"
  > {
  "aria-label"?: string;
  "aria-labelledby"?: string;
  className?: string;
  /** `75` or the Radix-era `[75]`. */
  defaultValue?: V;
  /** Names the thumb, so `<Label htmlFor={id}>` labels the slider. */
  id?: string;
  /** Called with the value in the shape you passed (`[75]` stays an array). */
  onValueChange?: (value: V) => void;
  /** Radix's `onValueCommit`, in the shape you passed. */
  onValueCommit?: (value: V) => void;
  ref?: React.Ref<HTMLDivElement>;
  /** `75` or the Radix-era `[75]`. */
  value?: V;
}

/**
 * Radix put `id` on the focusable thumb, so `<Label htmlFor={id}>` named it.
 * UI SDK's thumb input has its own id, so read that label's text instead.
 */
function useLabelFor(id: string | undefined) {
  const [text, setText] = useState<string>();
  useEffect(() => {
    if (!id) {
      return;
    }
    const label = Array.from(document.getElementsByTagName("label")).find(
      (element) => element.htmlFor === id
    );
    setText(label?.textContent?.trim() || undefined);
  }, [id]);
  return text;
}

function thumbCount(value: SliderValue | undefined) {
  return Array.isArray(value) ? value.length : 1;
}

function Slider<V extends SliderValue = SliderValue>({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  defaultValue,
  id,
  onValueChange,
  onValueCommit,
  value,
  ...props
}: BitSliderProps<V>) {
  const labelText = useLabelFor(ariaLabel || ariaLabelledBy ? undefined : id);
  const asArray = Array.isArray(value ?? defaultValue);
  const thumbs = thumbCount(value ?? defaultValue);

  return (
    <div className={cn("relative w-full", className)}>
      <UiSlider
        className={cn(
          "relative flex w-full touch-none select-none items-center",
          className
        )}
        defaultValue={toSliderValue(defaultValue)}
        onValueChange={
          onValueChange
            ? (next) => onValueChange(fromSliderValue(next, asArray) as V)
            : undefined
        }
        onValueCommit={
          onValueCommit
            ? (next) => onValueCommit(fromSliderValue(next, asArray) as V)
            : undefined
        }
        value={toSliderValue(value)}
        {...props}
      >
        <SliderControl className="relative flex w-full items-center">
          <SliderTrack className="relative h-2 w-full grow bg-secondary">
            <SliderIndicator className="absolute h-full bg-primary" />
            {Array.from({ length: thumbs }, (_, index) => (
              <SliderThumb
                aria-label={ariaLabel ?? labelText}
                aria-labelledby={ariaLabelledBy}
                className="block size-5 border-2 border-foreground bg-foreground ring-offset-background transition-colors data-disabled:pointer-events-none data-disabled:opacity-50 dark:border-ring dark:bg-ring"
                id={index === 0 ? id : undefined}
                index={index}
                // biome-ignore lint/suspicious/noArrayIndexKey: thumbs are positional
                key={index}
              />
            ))}
          </SliderTrack>
        </SliderControl>
      </UiSlider>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -my-1 border-foreground border-y-4 dark:border-ring"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -mx-1 border-foreground border-x-4 dark:border-ring"
      />
    </div>
  );
}

export { Slider };
