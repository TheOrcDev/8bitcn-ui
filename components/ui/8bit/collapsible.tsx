"use client";

/**
 * 8bitcn collapsible. Usage (the install printed it too):
 *
 * import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/8bit/collapsible";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <Collapsible open={open} onOpenChange={setOpen}>
 *   <CollapsibleTrigger asChild><Button>Toggle inventory</Button></CollapsibleTrigger>
 *   <CollapsibleContent>Potion x3, Sword x1</CollapsibleContent>
 * </Collapsible>
 *
 * - open/defaultOpen/onOpenChange(open) and disabled. A closed CollapsibleContent unmounts unless keepMounted (or forceMount).
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/collapsible)
 */

import {
  CollapsiblePanel as UiCollapsiblePanel,
  CollapsibleTrigger as UiCollapsibleTrigger,
  Collapsible as UiCollapsible,
} from "@ui-sdk/react/collapsible";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type UiRootProps = React.ComponentProps<typeof UiCollapsible>;

export interface BitCollapsibleProps extends Omit<UiRootProps, "className"> {
  /** Radix-era: render the only child as the root. */
  asChild?: boolean;
  className?: string;
}

/** `open`, `defaultOpen`, `onOpenChange(open)` and `disabled` work as with Radix. */
function Collapsible({
  asChild,
  render: renderProp,
  children,
  className,
  ...props
}: BitCollapsibleProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <div className={cn("relative", className)}>
      <UiCollapsible
        className={cn(className, "retro")}
        render={render}
        {...props}
      >
        {content}
      </UiCollapsible>
    </div>
  );
}

type UiTriggerProps = React.ComponentProps<typeof UiCollapsibleTrigger>;

export interface BitCollapsibleTriggerProps
  extends Omit<UiTriggerProps, "className"> {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
  className?: string;
}

function CollapsibleTrigger({
  asChild,
  render: renderProp,
  children,
  className,
  ...props
}: BitCollapsibleTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiCollapsibleTrigger
      className={cn(className, "retro")}
      render={render}
      {...props}
    >
      {content}
    </UiCollapsibleTrigger>
  );
}

type UiPanelProps = React.ComponentProps<typeof UiCollapsiblePanel>;

export interface BitCollapsibleContentProps
  extends Omit<UiPanelProps, "className"> {
  /** Radix-era: render the only child as the content. */
  asChild?: boolean;
  className?: string;
  /** Radix-era: keep the closed content in the page. UI SDK calls it `keepMounted`. */
  forceMount?: boolean;
}

function CollapsibleContent({
  asChild,
  render: renderProp,
  children,
  className,
  forceMount,
  keepMounted,
  ...props
}: BitCollapsibleContentProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiCollapsiblePanel
      className={cn(className, "retro")}
      keepMounted={keepMounted ?? forceMount}
      render={render}
      {...props}
    >
      {content}
    </UiCollapsiblePanel>
  );
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
