"use client";

/**
 * 8bitcn navigation-menu. Usage (the install printed it too):
 *
 * import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/components/ui/8bit/navigation-menu";
 *
 * <NavigationMenu>
 *   <NavigationMenuList>
 *     <NavigationMenuItem value="learn">
 *       <NavigationMenuTrigger>Learn</NavigationMenuTrigger>
 *       <NavigationMenuContent><NavigationMenuLink href="/docs">Docs</NavigationMenuLink></NavigationMenuContent>
 *     </NavigationMenuItem>
 *     <NavigationMenuItem><NavigationMenuLink href="/blog">Blog</NavigationMenuLink></NavigationMenuItem>
 *   </NavigationMenuList>
 * </NavigationMenu>
 *
 * Also exports: NavigationMenuIndicator, NavigationMenuViewport, navigationMenuTriggerStyle.
 * - value/defaultValue/onValueChange(value: string): the open item's value, "" when closed. orientation and delayDuration work; viewport={false} drops the shared viewport.
 * - NavigationMenuLink is an <a>: current (or active) marks the page, render={<Link href="..." />} (or asChild) swaps the element. It takes no onSelect: use onClick.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/navigation-menu)
 */

import {
  NavigationMenuContent as UiNavigationMenuContent,
  NavigationMenuIndicator as UiNavigationMenuIndicator,
  NavigationMenuItem as UiNavigationMenuItem,
  NavigationMenuLink as UiNavigationMenuLink,
  NavigationMenuList as UiNavigationMenuList,
  NavigationMenu as UiNavigationMenu,
  NavigationMenuTrigger as UiNavigationMenuTrigger,
  NavigationMenuViewport as UiNavigationMenuViewport,
} from "@ui-sdk/react/navigation-menu";
import { type VariantProps, cva } from "class-variance-authority";
import { ChevronDownIcon } from "lucide-react";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useState,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const navigationMenuVariants = cva("", {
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

export const navigationMenuTriggerStyle = cva(
  "group inline-flex h-9 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 data-open:hover:bg-accent data-open:text-accent-foreground data-open:focus:bg-accent data-open:bg-accent/50 focus-visible:ring-ring/50 outline-none transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1"
);

type FontVariantProps = VariantProps<typeof navigationMenuVariants>;

const getFontClassName = (font: FontVariantProps["font"]) =>
  navigationMenuVariants({ font });

type WithClassName<T> = Omit<T, "children" | "className"> & {
  children?: ReactNode;
  className?: string;
};

/** The whole bar: the viewport opens under it, as Radix's did, not under the trigger. */
const RootContext = createContext<HTMLElement | null>(null);

/** Radix closed every panel with `""`; UI SDK uses `null`. */
const toUiValue = (value: string | undefined) =>
  value === "" ? null : value;

type NavigationMenuProps = Omit<
  WithClassName<ComponentProps<typeof UiNavigationMenu<string>>>,
  "value" | "defaultValue" | "onValueChange"
> &
  FontVariantProps & {
    viewport?: boolean;
    /** The open item's value, `""` when every panel is closed, as with Radix. */
    value?: string;
    defaultValue?: string;
    onValueChange?: (value: string) => void;
    /** Radix-era name of `delay`. */
    delayDuration?: number;
    /** Radix-only, dropped: coming back right after closing skips the delay. */
    skipDelayDuration?: number;
    /** Radix-only, dropped: UI SDK reads the page's direction. */
    dir?: "ltr" | "rtl";
  };

/** `orientation` works as with Radix; links close the menu, as Radix's did. */
function NavigationMenu({
  "aria-label": ariaLabel = "Main",
  className,
  font,
  children,
  viewport = true,
  value,
  defaultValue,
  onValueChange,
  delay,
  // Radix's default.
  delayDuration = 200,
  skipDelayDuration: _skipDelayDuration,
  dir: _dir,
  ...props
}: NavigationMenuProps) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  return (
    <RootContext.Provider value={root}>
      <UiNavigationMenu<string>
        aria-label={ariaLabel}
        className={cn(
          "group/navigation-menu relative flex max-w-max flex-1 items-center justify-center",
          getFontClassName(font),
          className
        )}
        data-viewport={viewport}
        defaultValue={toUiValue(defaultValue)}
        delay={delay ?? delayDuration}
        onValueChange={
          onValueChange && ((next) => onValueChange(next ?? ""))
        }
        ref={setRoot}
        value={toUiValue(value)}
        {...props}
      >
        {children}
        {viewport && <NavigationMenuViewport />}
      </UiNavigationMenu>
    </RootContext.Provider>
  );
}

function NavigationMenuList({
  className,
  font,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuList>> &
  FontVariantProps) {
  return (
    <UiNavigationMenuList
      className={cn(
        "group flex flex-1 list-none items-center justify-center gap-1",
        getFontClassName(font),
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuItem({
  className,
  font,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuItem>> &
  FontVariantProps) {
  return (
    <UiNavigationMenuItem
      className={cn("relative", "static", getFontClassName(font), className)}
      {...props}
    />
  );
}

function NavigationMenuTrigger({
  className,
  font,
  children,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuTrigger>> &
  FontVariantProps) {
  return (
    <UiNavigationMenuTrigger
      className={cn(
        navigationMenuTriggerStyle(),
        "group",
        getFontClassName(font),
        className
      )}
      {...props}
    >
      {children}{" "}
      <ChevronDownIcon
        aria-hidden="true"
        className="relative top-[1px] ml-1 size-3 transition duration-300 group-data-open:rotate-180"
      />
    </UiNavigationMenuTrigger>
  );
}

function NavigationMenuContent({
  className,
  font,
  forceMount,
  keepMounted,
  // Without a viewport: the old `mt-1.5`.
  sideOffset = 6,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuContent>> &
  FontVariantProps & {
    /** Radix-era name of `keepMounted`. */
    forceMount?: boolean;
  }) {
  return (
    <UiNavigationMenuContent
      className={cn(
        "top-0 left-0 w-full p-2 pr-2.5 md:absolute md:w-auto",
        "transition-[opacity,translate] duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 data-[motion=from-end]:data-starting-style:translate-x-52 data-[motion=from-start]:data-starting-style:-translate-x-52 data-[motion=to-end]:data-ending-style:translate-x-52 data-[motion=to-start]:data-ending-style:-translate-x-52",
        "group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:m-0 group-data-[viewport=false]/navigation-menu:overflow-hidden group-data-[viewport=false]/navigation-menu:rounded-md group-data-[viewport=false]/navigation-menu:border group-data-[viewport=false]/navigation-menu:shadow **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none",
        getFontClassName(font),
        className
      )}
      keepMounted={keepMounted ?? forceMount}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function NavigationMenuViewport({
  className,
  font,
  align = "start",
  anchor,
  // Radix's viewport sat `mt-3` under the bar.
  sideOffset = 12,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuViewport>> &
  FontVariantProps) {
  const root = use(RootContext);
  return (
    <UiNavigationMenuViewport
      align={align}
      anchor={anchor ?? root}
      className={cn(
        "origin-top-center isolate z-50 m-0 h-(--viewport-height) w-(--viewport-width) overflow-hidden rounded-md border bg-popover p-0 text-popover-foreground shadow transition-[opacity,scale,width,height] duration-200 data-starting-style:scale-90 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0",
        getFontClassName(font),
        "shadow-[6px_0px_0px_0px_var(--foreground),-6px_0px_0px_0px_var(--foreground),0px_-6px_0px_0px_var(--foreground),0px_6px_0px_0px_var(--foreground)]",
        "dark:shadow-[6px_0px_0px_0px_var(--ring),-6px_0px_0px_0px_var(--ring),0px_-6px_0px_0px_var(--ring),0px_6px_0px_0px_var(--ring)]",
        className
      )}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function NavigationMenuLink({
  active,
  asChild,
  children,
  className,
  current,
  font,
  onSelect: _onSelect,
  render: renderProp,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuLink>> &
  FontVariantProps & {
    /** Radix-era name of `current`. */
    active?: boolean;
    /** Radix-era: render the only child as the link. Prefer `render={<Link href="…" />}`. */
    asChild?: boolean;
    /** Radix-only, dropped: use `onClick`, and `closeOnSelect` to keep the menu open. */
    onSelect?: (event: Event) => void;
  }) {
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );
  return (
    <UiNavigationMenuLink
      className={cn(
        "data-current:focus:bg-accent data-current:hover:bg-accent data-current:bg-accent/50 data-current:text-accent-foreground hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus-visible:ring-ring/50 [&_svg:not([class*='text-'])]:text-muted-foreground flex flex-col gap-1 rounded-sm p-2 text-sm transition-all outline-none focus-visible:ring-[3px] focus-visible:outline-1 [&_svg:not([class*='size-'])]:size-4",
        getFontClassName(font),
        className
      )}
      current={current ?? active}
      render={render}
      {...props}
    >
      {content}
    </UiNavigationMenuLink>
  );
}

/** Sits under the open trigger while a panel is open, as Radix's did. */
function NavigationMenuIndicator({
  className,
  font,
  ...props
}: WithClassName<ComponentProps<typeof UiNavigationMenuIndicator>> &
  FontVariantProps) {
  return (
    <UiNavigationMenuIndicator
      className={cn(
        "absolute top-full left-(--active-item-left) z-[1] flex h-1.5 w-(--active-item-width) items-end justify-center overflow-hidden opacity-0 transition-opacity data-open:opacity-100",
        getFontClassName(font),
        className
      )}
      {...props}
    >
      <div className="bg-foreground dark:bg-ring relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm shadow-md" />
    </UiNavigationMenuIndicator>
  );
}

export {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
};
