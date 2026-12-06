"use client";

/**
 * 8bitcn hover-card. Usage (the install printed it too):
 *
 * import { HoverCard, HoverCardTrigger, HoverCardContent } from "@/components/ui/8bit/hover-card";
 *
 * <HoverCard>
 *   <HoverCardTrigger><a href="/players/1">Player One</a></HoverCardTrigger>
 *   <HoverCardContent>Level 12 mage, 340 wins.</HoverCardContent>
 * </HoverCard>
 *
 * - Opens when the pointer rests on the trigger or keyboard focus stays on it. delay (or openDelay) defaults to 600 ms, closeDelay to 300 ms. Also open/defaultOpen/onOpenChange(open).
 * - HoverCardTrigger renders its only child (asChild is on by default); the trigger is an <a> by default, so give it an href.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/hover-card)
 */

import {
  HoverCardContent as UiHoverCardContent,
  HoverCard as UiHoverCard,
  HoverCardTrigger as UiHoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import { type VariantProps, cva } from "class-variance-authority";
import type { ComponentProps, ReactNode } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const hoverCardVariants = cva("", {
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

export interface BitHoverCardProps
  extends Omit<
      ComponentProps<typeof UiHoverCardContent>,
      "children" | "className"
    >,
    VariantProps<typeof hoverCardVariants> {
  children?: ReactNode;
  className?: string;
  /** Radix-era name of `keepMounted`. */
  forceMount?: boolean;
}

type BitHoverCardRootProps = ComponentProps<typeof UiHoverCard> & {
  /** Radix-era name of `delay`. */
  openDelay?: number;
};

/** `open`, `defaultOpen`, `onOpenChange(open)` and `closeDelay` work as with Radix. */
function HoverCard({ delay, openDelay, ...props }: BitHoverCardRootProps) {
  return <UiHoverCard delay={delay ?? openDelay} {...props} />;
}

type HoverCardTriggerProps = Omit<
  ComponentProps<typeof UiHoverCardTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. On by default, as before. */
  asChild?: boolean;
  className?: string;
};

function HoverCardTrigger({
  asChild = true,
  render: renderProp,
  children,
  className,
  ...props
}: HoverCardTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiHoverCardTrigger className={className} render={render} {...props}>
      {content}
    </UiHoverCardTrigger>
  );
}

function HoverCardContent({
  children,
  className,
  font,
  align = "center",
  forceMount,
  keepMounted,
  sideOffset = 4,
  ...props
}: BitHoverCardProps) {
  return (
    <UiHoverCardContent
      align={align}
      className={cn(
        "z-50 m-0 whitespace-normal text-start w-64 origin-(--transform-origin) rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-none transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
        "relative",
        hoverCardVariants({
          font,
          className,
        })
      )}
      keepMounted={keepMounted ?? forceMount}
      sideOffset={sideOffset}
      {...props}
    >
      {children}

      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </UiHoverCardContent>
  );
}

export { HoverCard, HoverCardTrigger, HoverCardContent };
