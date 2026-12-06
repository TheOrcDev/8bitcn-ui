"use client";

/**
 * 8bitcn scroll-area. Usage (the install printed it too):
 *
 * import { ScrollArea } from "@/components/ui/8bit/scroll-area";
 *
 * <ScrollArea className="h-48 w-64" aria-label="Quest log">
 *   {quests.map((quest) => (
 *     <p key={quest}>{quest}</p>
 *   ))}
 * </ScrollArea>
 *
 * Also exports: ScrollBar.
 * - Give it a fixed size with className; content taller than that scrolls. type ("hover" by default) and scrollHideDelay work as with Radix.
 * - aria-label (or aria-labelledby) moves to the scrolling viewport, which becomes a region landmark. It renders a vertical ScrollBar itself.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/scroll-area)
 */

import {
  ScrollAreaContent as UiScrollAreaContent,
  ScrollAreaCorner as UiScrollAreaCorner,
  ScrollAreaScrollbar as UiScrollAreaScrollbar,
  ScrollAreaThumb as UiScrollAreaThumb,
  ScrollAreaViewport as UiScrollAreaViewport,
  ScrollArea as UiScrollArea,
} from "@ui-sdk/react/scroll-area";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type UiScrollAreaProps = React.ComponentProps<typeof UiScrollArea>;

export interface BitScrollAreaProps
  extends Omit<UiScrollAreaProps, "className"> {
  className?: string;
}

/**
 * `type` and `scrollHideDelay` work as with Radix (`"hover"` and 600 ms by
 * default). An `aria-label` names the scrolling region: it moves to the
 * viewport, which becomes a `region` landmark.
 */
function ScrollArea({
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  className,
  children,
  ...props
}: BitScrollAreaProps) {
  const named = Boolean(ariaLabel || ariaLabelledBy);
  return (
    <UiScrollArea className={cn("relative", className)} {...props}>
      <UiScrollAreaViewport
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className="focus-visible:ring-ring/50 size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:outline-1"
        role={named ? "region" : undefined}
      >
        <UiScrollAreaContent>{children}</UiScrollAreaContent>
      </UiScrollAreaViewport>
      <ScrollBar />
      <UiScrollAreaCorner />
    </UiScrollArea>
  );
}

type UiScrollbarProps = React.ComponentProps<typeof UiScrollAreaScrollbar>;

export interface BitScrollBarProps extends Omit<UiScrollbarProps, "className"> {
  className?: string;
  /** Radix-era: always show the scrollbar. Use `type="always"` on `ScrollArea`. */
  forceMount?: boolean;
}

function ScrollBar({
  className,
  forceMount: _forceMount,
  orientation = "vertical",
  ...props
}: BitScrollBarProps) {
  return (
    <UiScrollAreaScrollbar
      className={cn(
        "flex touch-none p-px transition-colors select-none bg-foreground/30 dark:bg-ring/30 relative",
        "opacity-0 data-visible:opacity-100",
        orientation === "vertical" &&
          "h-full w-1.5 border-l border-l-transparent",
        orientation === "horizontal" &&
          "h-1.5 flex-col border-t border-t-transparent",
        className
      )}
      orientation={orientation}
      {...props}
    >
      <UiScrollAreaThumb
        className={cn(
          "relative dark:bg-ring rounded-none  flex-1 bg-foreground transition-none duration-75",
          orientation === "vertical" && "scale-x-250 ",
          orientation === "horizontal" && "scale-y-250 "
        )}
      />
    </UiScrollAreaScrollbar>
  );
}

export { ScrollArea, ScrollBar };
