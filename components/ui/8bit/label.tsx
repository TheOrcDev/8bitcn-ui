"use client";

/**
 * 8bitcn label. Usage (the install printed it too):
 *
 * import { Label } from "@/components/ui/8bit/label";
 * import { Input } from "@/components/ui/8bit/input";
 *
 * <Label htmlFor="email">Email</Label>
 * <Input id="email" type="email" />
 *
 * - htmlFor names the control with that id: Input, Textarea, Checkbox, Switch, a SelectTrigger.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/label)
 */

import { Label as UiLabel } from "@ui-sdk/react/label";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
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

export interface BitLabelProps
  extends Omit<React.ComponentProps<typeof UiLabel>, "children" | "className">,
    VariantProps<typeof inputVariants> {
  /** Radix-era: render the only child as the label element. */
  asChild?: boolean;
  children?: React.ReactNode;
  className?: string;
}

/**
 * `htmlFor` names the control with that id, as with Radix. UI SDK's Label
 * also names controls a native label can't reach (a radio group, a slider
 * thumb) and moves focus into them on a press.
 */
function Label({
  asChild = false,
  render: renderProp,
  children,
  className,
  font,
  ...props
}: BitLabelProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );

  return (
    <UiLabel
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-data-disabled:cursor-not-allowed peer-data-disabled:opacity-50",
        className,
        font !== "normal" && "retro"
      )}
      render={render}
      {...props}
    >
      {content}
    </UiLabel>
  );
}

export { Label };
