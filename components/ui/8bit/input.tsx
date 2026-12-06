"use client";

/**
 * 8bitcn input. Usage (the install printed it too):
 *
 * import { Input } from "@/components/ui/8bit/input";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Label htmlFor="name">Display name</Label>
 * <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Player One" />
 *
 * - Every native input prop works (type, required, aria-invalid, ...). onValueChange(value) is there too.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/input)
 */

import { Input as UiInput } from "@ui-sdk/react/input";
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

type UiInputProps = React.ComponentProps<typeof UiInput>;

export interface BitInputProps
  extends Omit<UiInputProps, "className" | "defaultValue" | "value">,
    VariantProps<typeof inputVariants> {
  /** Radix-era prop; it never changed the rendered element. */
  asChild?: boolean;
  className?: string;
  /** Radix-era inputs took numbers too; UI SDK holds a string. */
  defaultValue?: string | number | readonly string[];
  value?: string | number | readonly string[];
}

const toText = (value: BitInputProps["value"]) =>
  value === undefined ? undefined : String(value);

// The base look the Radix version got from shadcn's input, kept inline so the
// item no longer needs the shadcn `input` registry dependency.
const baseInputClasses =
  "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input flex h-9 w-full min-w-0 rounded-md border bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive";

/**
 * `value`, `defaultValue`, `onChange` and every native input prop work as
 * before; `onValueChange(value, details)` is new.
 */
function Input({
  asChild: _asChild,
  className,
  defaultValue,
  font,
  value,
  ...props
}: BitInputProps) {
  return (
    <div
      className={cn(
        "relative border-y-6 border-foreground dark:border-ring !p-0 flex items-center",
        className
      )}
    >
      <UiInput
        {...props}
        className={cn(
          baseInputClasses,
          "rounded-none ring-0 !w-full",
          font !== "normal" && "retro",
          className
        )}
        data-slot="input"
        defaultValue={toText(defaultValue)}
        value={toText(value)}
      />

      <div
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}

export { Input };
