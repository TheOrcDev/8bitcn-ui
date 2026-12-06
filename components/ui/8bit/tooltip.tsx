"use client";

/**
 * 8bitcn tooltip. Usage (the install printed it too):
 *
 * import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/8bit/tooltip";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <Tooltip>
 *   <TooltipTrigger><Button size="icon" type="button" aria-label="Username help">?</Button></TooltipTrigger>
 *   <TooltipContent>3 to 16 letters or digits</TooltipContent>
 * </Tooltip>
 *
 * Also exports: TooltipProvider.
 * - Opens on hover and on keyboard focus. TooltipTrigger renders its only child as the trigger (asChild is on by default). No TooltipProvider needed; delayDuration works on Tooltip.
 * - The content has role tooltip and stays in the page with hidden while closed.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/tooltip)
 */

import {
  TooltipArrow as UiTooltipArrow,
  TooltipContent as UiTooltipContent,
  Tooltip as UiTooltip,
  TooltipTrigger as UiTooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { type VariantProps, cva } from "class-variance-authority";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const tooltipVariants = cva("", {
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

/**
 * Radix added its arrow and the content wrapper to `sideOffset`; measured
 * against the Radix version, the tooltip sat 10px further from the trigger.
 */
const RADIX_EXTRA_OFFSET = 10;

/** The Radix-era provider's `delayDuration`, read by every Tooltip inside it. */
const TooltipDelayContext = createContext<number | undefined>(undefined);

export interface BitTooltipContentProps
  extends Omit<
      ComponentProps<typeof UiTooltipContent>,
      "children" | "className"
    >,
    VariantProps<typeof tooltipVariants> {
  children?: ReactNode;
  className?: string;
}

function TooltipContent({
  className,
  children,
  font,
  sideOffset = 0,
  ...props
}: BitTooltipContentProps) {
  const color = tooltipVariants({ font });

  return (
    <div className={cn("relative inline-flex", className)}>
      <UiTooltipContent
        {...props}
        className={cn(
          "bg-primary text-primary-foreground z-50 m-0 whitespace-normal text-start w-fit origin-(--transform-origin) rounded-md px-3 py-1.5 text-xs text-balance transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
          "rounded-none",
          color,
          className
        )}
        sideOffset={sideOffset + RADIX_EXTRA_OFFSET}
      >
        {children}
        <UiTooltipArrow className="bg-primary z-50 size-2.5 rotate-45 rounded-[2px] data-[side=bottom]:-top-1 data-[side=left]:-right-1 data-[side=right]:-left-1 data-[side=top]:-bottom-1" />
        <div
          aria-hidden="true"
          className={cn(
            "absolute top-1.5 bottom-1.5 -left-1.5 w-1.5 bg-primary",
            color
          )}
        />
        <div
          aria-hidden="true"
          className={cn(
            "absolute top-1.5 bottom-1.5 -right-1.5 w-1.5 bg-primary ",
            color
          )}
        />
      </UiTooltipContent>
    </div>
  );
}

export interface BitTooltipProps
  extends ComponentProps<typeof UiTooltip>,
    VariantProps<typeof tooltipVariants> {
  /** Radix-era name of `delay`. */
  delayDuration?: number;
}

/** `open`, `defaultOpen` and `onOpenChange(open)` work as with Radix. */
function Tooltip({
  children,
  delay,
  delayDuration,
  font: _font,
  ...props
}: BitTooltipProps) {
  const providerDelay = use(TooltipDelayContext);
  return (
    <UiTooltip delay={delay ?? delayDuration ?? providerDelay} {...props}>
      {children}
    </UiTooltip>
  );
}

export interface BitTooltipProviderProps {
  children?: ReactNode;
  /** The delay for every Tooltip inside, unless one sets its own. */
  delayDuration?: number;
  /** Radix-only, dropped: UI SDK tooltips skip the delay on their own. */
  skipDelayDuration?: number;
  /** Radix-only, dropped. */
  disableHoverableContent?: boolean;
}

/** Radix-era: UI SDK tooltips need no provider. Kept to pass `delayDuration` down. */
function TooltipProvider({
  children,
  delayDuration = 0,
}: BitTooltipProviderProps) {
  return (
    <TooltipDelayContext.Provider value={delayDuration}>
      {children}
    </TooltipDelayContext.Provider>
  );
}

type TooltipTriggerProps = Omit<
  ComponentProps<typeof UiTooltipTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. On by default, as before. */
  asChild?: boolean;
  className?: string;
};

function TooltipTrigger({
  children,
  asChild = true,
  render: renderProp,
  ...props
}: TooltipTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiTooltipTrigger render={render} {...props}>
      {content}
    </UiTooltipTrigger>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
