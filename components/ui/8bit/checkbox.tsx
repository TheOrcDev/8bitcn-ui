"use client";

/**
 * 8bitcn checkbox. Usage (the install printed it too):
 *
 * import { Checkbox } from "@/components/ui/8bit/checkbox";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Checkbox id="terms" checked={accepted} onCheckedChange={(checked) => setAccepted(checked === true)} />
 * <Label htmlFor="terms">I accept the terms</Label>
 *
 * - checked: true | false | "indeterminate". Also defaultChecked, disabled, required, name, value.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/checkbox)
 */

import {
  CheckboxIndicator,
  Checkbox as UiCheckbox,
} from "@ui-sdk/react/checkbox";
import { type VariantProps, cva } from "class-variance-authority";
import { CheckIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const checkboxVariants = cva("", {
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

type UiCheckboxProps = React.ComponentProps<typeof UiCheckbox>;

export interface BitCheckboxProps
  extends Omit<UiCheckboxProps, "className">,
    VariantProps<typeof checkboxVariants> {
  /** Radix-era prop; it never changed the rendered element. */
  asChild?: boolean;
  className?: string;
}

// The base look the Radix version got from shadcn's checkbox, kept inline so
// the item no longer needs the shadcn `checkbox` registry dependency.
const baseCheckboxClasses =
  "peer border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive size-4 shrink-0 rounded-[4px] border shadow-xs transition-shadow outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50";

/**
 * `checked` (`true`, `false` or `"indeterminate"`), `defaultChecked`,
 * `onCheckedChange(checked)`, `disabled`, `required`, `name` and `value`
 * work as with Radix.
 */
function Checkbox({
  asChild: _asChild,
  className,
  font,
  ...props
}: BitCheckboxProps) {
  return (
    <div
      className={cn(
        "relative flex items-center justify-center border-y-6 border-foreground dark:border-ring",
        className
      )}
    >
      <UiCheckbox
        className={cn(
          baseCheckboxClasses,
          "rounded-none size-5 ring-0 border-none",
          font !== "normal" && "retro",
          className
        )}
        {...props}
      >
        <CheckboxIndicator className="flex items-center justify-center text-current transition-none">
          <CheckIcon aria-hidden="true" className="size-3.5" />
        </CheckboxIndicator>
      </UiCheckbox>

      <div
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />
    </div>
  );
}

export { Checkbox };
