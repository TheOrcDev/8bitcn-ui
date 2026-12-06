"use client";

/**
 * 8bitcn tabs. Usage (the install printed it too):
 *
 * import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/components/ui/8bit/tabs";
 *
 * <Tabs defaultValue="profile">
 *   <TabsList>
 *     <TabsTrigger value="profile">Profile</TabsTrigger>
 *     <TabsTrigger value="preferences">Preferences</TabsTrigger>
 *   </TabsList>
 *   <TabsContent value="profile">...</TabsContent>
 *   <TabsContent value="preferences">...</TabsContent>
 * </Tabs>
 *
 * - value/defaultValue/onValueChange(value: string), orientation, activationMode as with Radix. A hidden panel unmounts unless keepMounted (or forceMount): keep form state in the parent.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/tabs)
 */

import {
  TabsList as UiTabsList,
  TabsPanel as UiTabsPanel,
  TabsTab as UiTabsTab,
  Tabs as UiTabs,
} from "@ui-sdk/react/tabs";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";
import { useCallback, useRef, useState } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const tabsVariants = cva("", {
  variants: {
    variant: {
      default: "bg-primary",
      retro: "retro",
    },
    font: {
      normal: "",
      retro: "retro",
    },
  },
  defaultVariants: {
    font: "retro",
  },
});

type UiTabsProps = React.ComponentProps<typeof UiTabs<string>>;

export interface BitTabsProps
  extends Omit<
      UiTabsProps,
      "className" | "defaultValue" | "onValueChange" | "value"
    >,
    VariantProps<typeof tabsVariants> {
  /** Radix-era: `"manual"` waits for Enter or Space. UI SDK calls it `activation`. */
  activationMode?: "automatic" | "manual";
  /** Radix-era: render the only child as the root. */
  asChild?: boolean;
  className?: string;
  defaultValue?: string;
  /** Radix-era signature: `""` when nothing is selected; `details` is extra. */
  onValueChange?: (value: string, details?: unknown) => void;
  value?: string;
}

const WHITESPACE = /\s+/g;

function normalize(text: string | null | undefined) {
  return (text ?? "").replace(WHITESPACE, " ").trim().toLowerCase();
}

/**
 * The value of the tab `next` names: its value, its name, or the start of its
 * name ("Past Performance" for a tab that reads "Past Performance 3"). An
 * agent names tabs by their label, and while the tab strip is hidden (a
 * narrow layout that shows a select instead) UI SDK passes that label on as
 * it is, which would select no panel. `undefined` when no tab fits.
 */
function tabValue(root: HTMLElement | null, next: string) {
  const tabs = Array.from(
    root?.querySelectorAll<HTMLElement>("[data-tab-value]") ?? []
  ).filter((tab) => tab.closest("[data-slot='tabs']") === root);
  if (tabs.length === 0) {
    return next;
  }
  const byValue = tabs.find((tab) => tab.dataset.tabValue === next);
  if (byValue) {
    return next;
  }
  const wanted = normalize(next);
  const names = tabs.map((tab) => ({
    name: normalize(tab.getAttribute("aria-label") ?? tab.textContent),
    value: tab.dataset.tabValue,
  }));
  const exact = names.filter((tab) => tab.name === wanted);
  const starts = names.filter((tab) => tab.name.startsWith(`${wanted} `));
  const [found] = exact.length === 1 ? exact : starts;
  return exact.length === 1 || starts.length === 1 ? found.value : undefined;
}

/**
 * `value`, `defaultValue`, `onValueChange(value)`, `orientation` and
 * `activationMode` work as with Radix. A tab's label also selects it, so an
 * agent can name "Past Performance" whether or not the tab strip shows.
 */
function Tabs({
  activation,
  activationMode,
  asChild,
  render: renderProp,
  children,
  className,
  defaultValue,
  font,
  onValueChange,
  ref,
  value,
  variant: _variant,
  ...props
}: BitTabsProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mergedRef = useCallback(
    (node: HTMLDivElement | null) => {
      rootRef.current = node;
      if (typeof ref === "function") {
        return ref(node);
      }
      if (ref) {
        ref.current = node;
        return () => {
          ref.current = null;
        };
      }
    },
    [ref]
  );
  // Once a tab is chosen, Tabs pass UI SDK the value, so a label can become
  // its tab's value before it's stored, controlled or not. Until then an
  // uncontrolled Tabs without `defaultValue` leaves the value to UI SDK, which
  // selects the first enabled tab (on the server too), as Radix did.
  const [uncontrolled, setUncontrolled] = useState<string | null | undefined>(
    defaultValue
  );
  const controlled = value !== undefined;
  const sdkHoldsValue = !controlled && uncontrolled === undefined;
  const handleValueChange = useCallback(
    (next: string | null, details?: { cancel?: () => void }) => {
      const mapped = next === null ? null : tabValue(rootRef.current, next);
      if (sdkHoldsValue && mapped !== next) {
        // No tab fits, or a label stands for its tab's value: keep UI SDK
        // from storing the label while it still holds the value itself.
        details?.cancel?.();
      }
      if (mapped === undefined) {
        return;
      }
      if (!controlled) {
        setUncontrolled(mapped);
      }
      onValueChange?.(mapped ?? "", details);
    },
    [controlled, onValueChange, sdkHoldsValue]
  );
  let rootValue: string | null | undefined = uncontrolled;
  if (controlled) {
    rootValue = value || null;
  }
  return (
    <UiTabs<string>
      {...props}
      activation={activation ?? activationMode}
      className={cn(
        "flex flex-col gap-2",
        "relative",
        font !== "normal" && "retro",
        className
      )}
      data-slot="tabs"
      onValueChange={handleValueChange}
      ref={mergedRef}
      render={render}
      value={rootValue}
    >
      {content}
    </UiTabs>
  );
}

type UiListProps = React.ComponentProps<typeof UiTabsList>;

export interface BitTabsListProps extends Omit<UiListProps, "className"> {
  /** Radix-era: render the only child as the list. */
  asChild?: boolean;
  className?: string;
  /** Radix-era: arrow keys wrap. Set `loop` on `Tabs` instead. */
  loop?: boolean;
}

function TabsList({
  asChild,
  render: renderProp,
  className,
  children,
  loop: _loop,
  ...props
}: BitTabsListProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiTabsList
      {...props}
      className={cn(
        "bg-muted text-muted-foreground inline-flex h-9 w-fit items-center justify-center rounded-lg p-[3px]",
        "relative bg-card rounded-none",
        className
      )}
      render={render}
    >
      <div
        className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />

      <div
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        aria-hidden="true"
      />
      {content}
    </UiTabsList>
  );
}

type UiTabProps = React.ComponentProps<typeof UiTabsTab>;

export interface BitTabsTriggerProps extends Omit<UiTabProps, "className"> {
  /** Radix-era: render the only child as the tab. */
  asChild?: boolean;
  className?: string;
}

function TabsTrigger({
  asChild,
  render: renderProp,
  className,
  children,
  value,
  ...props
}: BitTabsTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiTabsTab
      className={cn(
        "data-selected:bg-background dark:data-selected:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring dark:data-selected:border-input dark:data-selected:bg-input/30 text-foreground dark:text-muted-foreground inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 data-selected:shadow-sm [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "border-none data-selected:bg-accent data-selected:text-foreground text-muted-foreground rounded-none",
        className
      )}
      data-tab-value={value}
      render={render}
      value={value}
      {...props}
    >
      {content}
    </UiTabsTab>
  );
}

type UiPanelProps = React.ComponentProps<typeof UiTabsPanel>;

export interface BitTabsContentProps extends Omit<UiPanelProps, "className"> {
  /** Radix-era: render the only child as the panel. */
  asChild?: boolean;
  className?: string;
  /** Radix-era: keep the hidden panel in the page. UI SDK calls it `keepMounted`. */
  forceMount?: boolean;
}

function TabsContent({
  asChild,
  render: renderProp,
  children,
  className,
  forceMount,
  keepMounted,
  ...props
}: BitTabsContentProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiTabsPanel
      className={cn("flex-1 outline-none", className)}
      keepMounted={keepMounted ?? forceMount}
      render={render}
      {...props}
    >
      {content}
    </UiTabsPanel>
  );
}

export { Tabs, TabsList, TabsContent, TabsTrigger };
