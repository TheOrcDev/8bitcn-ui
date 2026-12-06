"use client";

/**
 * 8bitcn radio-group. Usage (the install printed it too):
 *
 * import { RadioGroup, RadioGroupItem } from "@/components/ui/8bit/radio-group";
 *
 * <RadioGroup value={level} onValueChange={setLevel} aria-label="Difficulty">
 *   <div className="flex items-center gap-2">
 *     <RadioGroupItem value="easy" aria-label="Easy" />
 *     <span>Easy</span>
 *   </div>
 *   <div className="flex items-center gap-2">
 *     <RadioGroupItem value="hard" aria-label="Hard" />
 *     <span>Hard</span>
 *   </div>
 * </RadioGroup>
 *
 * - value/defaultValue/onValueChange(value: string); "" (or no value) checks nothing, and clearing reports "". Also disabled, required, name, loop. dir and orientation are ignored.
 * - The group has role radiogroup and each RadioGroupItem (value is required) role radio: name each item with aria-label.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/radio-group)
 */

import {
  Radio,
  RadioIndicator,
  RadioGroup as UiRadioGroup,
} from "@ui-sdk/react/radio";
import { cva } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const radioGroupVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
  },
  defaultVariants: {
    font: "retro",
  },
});

type UiRadioGroupProps = React.ComponentProps<typeof UiRadioGroup<string>>;

export interface BitRadioGroupProps
  extends Omit<
    UiRadioGroupProps,
    "className" | "defaultValue" | "onValueChange" | "value"
  > {
  className?: string;
  /** Radix-era: `""` (or no value) checks nothing. */
  defaultValue?: string;
  /** Radix-era; UI SDK's arrow keys move both ways, so it's ignored. */
  dir?: "ltr" | "rtl";
  /** Radix-era signature: clearing reports `""`; `details` is extra. */
  onValueChange?: (value: string, details?: unknown) => void;
  /** Radix-era; UI SDK's arrow keys move both ways, so it's ignored. */
  orientation?: "horizontal" | "vertical";
  value?: string;
}

const toUiValue = (value: string | undefined) =>
  value === "" ? null : value;

/**
 * `value`, `defaultValue`, `onValueChange(value)`, `disabled`, `required`,
 * `name` and `loop` work as with Radix.
 */
function RadioGroup({
  className,
  defaultValue,
  dir: _dir,
  onValueChange,
  orientation,
  value,
  ...props
}: BitRadioGroupProps) {
  const uiProps = {
    ...props,
    "aria-orientation": orientation,
    className: cn("grid gap-2", className),
    defaultValue: toUiValue(defaultValue),
    onValueChange: onValueChange
      ? (next: string | null, details: unknown) =>
          onValueChange(next ?? "", details)
      : undefined,
    value: toUiValue(value),
  } as unknown as UiRadioGroupProps;
  return <UiRadioGroup<string> {...uiProps} />;
}

export interface BitRadioGroupItemProps
  extends Omit<React.ComponentProps<typeof Radio>, "className"> {
  className?: string;
}

function RadioGroupItem({ className, ...props }: BitRadioGroupItemProps) {
  return (
    <div className={cn("relative", className)}>
      <Radio
        className={cn(
          "flex items-center justify-center rounded-none border-none py-3 peer border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 size-4 shrink-0 outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          "data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary",
          className
        )}
        {...props}
      >
        <RadioIndicator>
          <svg
            viewBox="0 0 256 256"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
            stroke="currentColor"
            strokeWidth="0"
            className="w-2.5"
            aria-hidden="true"
          >
            <rect x="30" y="35" width="200" height="200" rx="0" />
            <rect x="80" y="5" width="100" height="200" rx="0" />
            <rect x="0" y="85" width="100" height="100" rx="0" />
            <rect x="80" y="65" width="100" height="200" rx="0" />
            <rect x="200" y="85" width="100" height="100" rx="0" />
          </svg>
        </RadioIndicator>
      </Radio>

      <div className="absolute top-[0px] w-2.5 left-1.5 h-1 bg-foreground dark:bg-ring" />
      <div className="absolute top-[0px] w-2.5 right-1.5 h-1 bg-foreground dark:bg-ring" />

      <div className="absolute bottom-[0px] w-2.5 left-1.5 h-1 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-[0px] w-2.5 right-1.5 h-1 bg-foreground dark:bg-ring" />

      <div className="absolute top-[4px] -left-1 w-1 h-[15px] bg-foreground dark:bg-ring" />
      <div className="absolute top-[4px] -right-1 w-1 h-[15px] bg-foreground dark:bg-ring" />

      <div className="absolute top-[2px] -right-0.5 w-1 h-1 bg-foreground dark:bg-ring" />
      <div className="absolute top-[2px] -left-0.5 w-1 h-1 bg-foreground dark:bg-ring" />

      <div className="absolute bottom-[2px] -right-0.5 w-1 h-1 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-[2px] -left-0.5 w-1 h-1 bg-foreground dark:bg-ring" />
    </div>
  );
}

export { RadioGroup, RadioGroupItem };
