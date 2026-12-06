"use client";

/**
 * 8bitcn textarea. Usage (the install printed it too):
 *
 * import { Textarea } from "@/components/ui/8bit/textarea";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Label htmlFor="bio">Bio</Label>
 * <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell us about your hero" />
 *
 * - Every native textarea prop works (rows, maxLength, required, aria-invalid, ...). onValueChange(value, details) is there too. value/defaultValue are held as a string.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/textarea)
 */

import { Textarea as UiTextarea } from "@ui-sdk/react/textarea";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const inputVariants = cva("", {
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

type UiTextareaProps = React.ComponentProps<typeof UiTextarea>;

export interface BitTextareaProps
  extends Omit<UiTextareaProps, "className" | "defaultValue" | "value">,
    VariantProps<typeof inputVariants> {
  /** Radix-era prop; it never changed the rendered element. */
  asChild?: boolean;
  className?: string;
  /** Radix-era textareas took numbers too; UI SDK holds a string. */
  defaultValue?: string | number | readonly string[];
  value?: string | number | readonly string[];
}

const toText = (value: BitTextareaProps["value"]) =>
  value === undefined ? undefined : String(value);

// The base look the Radix version got from shadcn's textarea, kept inline so
// the item no longer needs the shadcn `textarea` registry dependency.
const baseTextareaClasses =
  "border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 flex field-sizing-content min-h-16 w-full rounded-md border bg-transparent px-3 py-2 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

/**
 * `value`, `defaultValue`, `onChange` and every native textarea prop work as
 * before; `onValueChange(value, details)` is new.
 */
function Textarea({
  asChild: _asChild,
  className,
  defaultValue,
  font,
  value,
  ...props
}: BitTextareaProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <UiTextarea
        {...props}
        className={cn(
          baseTextareaClasses,
          "rounded-none transition-transform ring-0 border-0",
          font !== "normal" && "retro",
          className
        )}
        data-slot="textarea"
        defaultValue={toText(defaultValue)}
        value={toText(value)}
      />

      <div
        className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />

      <div
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}

export { Textarea };
