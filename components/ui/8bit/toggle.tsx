"use client";

/**
 * 8bitcn toggle. Usage (the install printed it too):
 *
 * import { Toggle } from "@/components/ui/8bit/toggle";
 *
 * <Toggle pressed={bold} onPressedChange={setBold} aria-label="Bold">B</Toggle>
 *
 * - pressed/defaultPressed/onPressedChange(pressed: boolean), disabled as with Radix. It is a button with aria-pressed; an icon-only toggle needs an aria-label.
 * - variant: default | outline. size: default | sm | lg. asChild renders your element.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/toggle)
 */

import { Toggle as UiToggle } from "@ui-sdk/react/toggle";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const toggleVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "bg-transparent",
      outline:
        "bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground",
    },
    size: {
      default: "h-9 px-2 min-w-9",
      sm: "h-8 px-1.5 min-w-8",
      lg: "h-10 px-2.5 min-w-10",
    },
  },
  defaultVariants: {
    variant: "default",
    font: "retro",
    size: "default",
  },
});

// The base look the Radix version got from shadcn's toggle, kept inline so
// the item no longer needs the shadcn `toggle` registry dependency.
const baseToggleVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors hover:bg-muted hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 data-pressed:bg-accent data-pressed:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-2 min-w-9",
        sm: "h-8 px-1.5 min-w-8",
        lg: "h-10 px-2.5 min-w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type UiToggleProps = React.ComponentProps<typeof UiToggle>;

export interface BitToggleProps
  extends Omit<UiToggleProps, "children" | "className">,
    VariantProps<typeof toggleVariants> {
  /** Radix-era: render the only child as the toggle element. */
  asChild?: boolean;
  children?: React.ReactNode;
  className?: string;
}

/**
 * `pressed`, `defaultPressed`, `onPressedChange(pressed)` and `disabled` work
 * as with Radix.
 */
function Toggle({
  asChild = false,
  render: renderProp,
  children,
  className,
  font,
  size,
  variant,
  ...props
}: BitToggleProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );

  return (
    <UiToggle
      {...props}
      className={cn(
        baseToggleVariants({ variant, size }),
        "rounded-none active:translate-y-1 transition-transform relative border-none active:translate-x-1",
        "data-pressed:bg-primary data-pressed:text-primary-foreground",
        font !== "normal" && "retro",
        className
      )}
      render={render}
    >
      {content}

      {variant === "outline" && (
        <>
          <span
            className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
            aria-hidden="true"
          />

          <span
            className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
            aria-hidden="true"
          />
        </>
      )}
    </UiToggle>
  );
}

export { Toggle, toggleVariants };
