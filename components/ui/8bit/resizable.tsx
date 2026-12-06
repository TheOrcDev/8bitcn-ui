"use client";

/**
 * 8bitcn resizable. Usage (the install printed it too):
 *
 * import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/8bit/resizable";
 *
 * <ResizablePanelGroup orientation="horizontal" className="h-48" onLayoutCommit={setLayout}>
 *   <ResizablePanel defaultSize={30} minSize={15}>Menu</ResizablePanel>
 *   <ResizableHandle withHandle aria-label="Resize panels" />
 *   <ResizablePanel defaultSize={70}>Map</ResizablePanel>
 * </ResizablePanelGroup>
 *
 * - orientation (or the older direction), autoSaveId. Layouts are number[] in percent: onLayoutChange(layout) on every frame, onLayoutCommit(layout) when a drag ends.
 * - Panels take defaultSize, minSize, maxSize, collapsible, collapsedSize (numbers are percent, or "240px"). The handle has role separator: name it with aria-label. Give the group a height.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/resizable)
 */

import {
  ResizableHandle as UiResizableHandle,
  ResizablePanel as UiResizablePanel,
  Resizable as UiResizable,
} from "@ui-sdk/react/resizable";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type UiResizableProps = React.ComponentProps<typeof UiResizable>;

export interface BitResizablePanelGroupProps
  extends Omit<UiResizableProps, "children" | "className"> {
  children?: React.ReactNode;
  className?: string;
  /** react-resizable-panels v3 name for `orientation`. */
  direction?: "horizontal" | "vertical";
}

/**
 * `orientation` (or the older `direction`), `autoSaveId` and `storage` work
 * as before. Layouts are `number[]` in percent; `onLayoutChange` runs on
 * every frame and `onLayoutCommit` once an interaction ends.
 */
const ResizablePanelGroup = ({
  className,
  children,
  direction,
  orientation,
  ...props
}: BitResizablePanelGroupProps) => (
  <div className={cn("w-full h-full relative", className)}>
    <UiResizable
      className="flex h-full w-full data-[orientation=vertical]:flex-col"
      orientation={orientation ?? direction}
      {...props}
    >
      {children}
      <div className="absolute top-0 left-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute top-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute top-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
    </UiResizable>
  </div>
);

type UiPanelProps = React.ComponentProps<typeof UiResizablePanel>;

export interface BitResizablePanelProps extends Omit<UiPanelProps, "className"> {
  className?: string;
}

/** `id`, `defaultSize`, `minSize`, `maxSize`, `collapsible` and `collapsedSize` work as before. */
function ResizablePanel({
  className,
  children,
  ...props
}: BitResizablePanelProps) {
  return (
    <UiResizablePanel className={cn("overflow-auto", className)} {...props}>
      {children}
    </UiResizablePanel>
  );
}

type UiHandleProps = React.ComponentProps<typeof UiResizableHandle>;

export interface BitResizableHandleProps
  extends Omit<UiHandleProps, "className"> {
  className?: string;
  /** Show the pixel grip in the middle of the handle. */
  withHandle?: boolean;
}

/** Name every handle with `aria-label`, like "Resize panels". */
const ResizableHandle = ({
  withHandle,
  className,
  ...props
}: BitResizableHandleProps) => (
  <UiResizableHandle
    className={cn(
      "relative flex w-[1px] items-center justify-center after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 data-[orientation=vertical]:h-[6px] data-[orientation=vertical]:w-full data-[orientation=vertical]:after:left-0 data-[orientation=vertical]:after:h-1 data-[orientation=vertical]:after:w-full data-[orientation=vertical]:after:-translate-y-1/2 data-[orientation=vertical]:after:translate-x-0 [&[data-orientation=vertical]>div]:rotate-90 focus:dark:outline-ring",
      "bg-foreground dark:bg-ring",
      className
    )}
    {...props}
  >
    <div className="absolute w-[6px] h-full border bg-foreground dark:bg-ring border-foreground dark:border-ring pointer-events-none" />
    {withHandle && (
      <div className="relative w-[12px] aspect-video h-[20px] z-10 border-3 border-foreground dark:border-ring" />
    )}
  </UiResizableHandle>
);

export { ResizablePanelGroup, ResizablePanel, ResizableHandle };
