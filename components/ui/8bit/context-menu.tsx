"use client";

/**
 * 8bitcn context-menu. Usage (the install printed it too):
 *
 * import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuSeparator } from "@/components/ui/8bit/context-menu";
 *
 * <ContextMenu>
 *   <ContextMenuTrigger>Right-click the map</ContextMenuTrigger>
 *   <ContextMenuContent>
 *     <ContextMenuItem onSelect={() => setAction("Ping")}>Ping</ContextMenuItem>
 *     <ContextMenuSeparator />
 *     <ContextMenuItem onSelect={removeMarker}>Remove marker</ContextMenuItem>
 *   </ContextMenuContent>
 * </ContextMenu>
 *
 * Also exports: ContextMenuCheckboxItem, ContextMenuRadioItem, ContextMenuLabel, ContextMenuShortcut, ContextMenuGroup, ContextMenuPortal, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuRadioGroup.
 * - ContextMenuTrigger is a span that opens on right-click, long press or Shift+F10; asChild uses your element. ContextMenu takes onOpenChange(open) and modal.
 * - ContextMenuCheckboxItem (checked/onCheckedChange) and ContextMenuRadioItem (inside ContextMenuRadioGroup) close the menu on select; closeOnSelect={false} keeps it open.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/context-menu)
 */

import {
  MenuCheckboxItem as UiMenuCheckboxItem,
  MenuContent as UiMenuContent,
  MenuContextTrigger as UiMenuContextTrigger,
  MenuGroup as UiMenuGroup,
  MenuItem as UiMenuItem,
  MenuItemIndicator as UiMenuItemIndicator,
  Menu as UiMenu,
  MenuRadioGroup as UiMenuRadioGroup,
  MenuRadioItem as UiMenuRadioItem,
  MenuSeparator as UiMenuSeparator,
  MenuSub as UiMenuSub,
  MenuSubContent as UiMenuSubContent,
  MenuSubTrigger as UiMenuSubTrigger,
} from "@ui-sdk/react/menu";
import { ChevronRight, Circle } from "lucide-react";
import { Children, type ComponentProps, type ReactNode, useId } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type WithClassName<T> = Omit<T, "children" | "className"> & {
  children?: ReactNode;
  className?: string;
};

/** Radix-only content props that UI SDK has no use for. */
interface RadixContentProps {
  /** Radix-only, dropped: UI SDK always flips away from edges. */
  avoidCollisions?: boolean;
  /** Radix-era name of `keepMounted`. */
  forceMount?: boolean;
  /** Radix-only, dropped. */
  hideWhenDetached?: boolean;
  /** Radix-only, dropped: set `loop` on ContextMenu instead. */
  loop?: boolean;
  /** Radix-only, dropped. */
  sticky?: "partial" | "always";
}

/** `onOpenChange(open)` and `modal` work as with Radix. */
function ContextMenu({
  dir: _dir,
  ...props
}: ComponentProps<typeof UiMenu> & {
  /** Radix-only, dropped: UI SDK reads the page's direction. */
  dir?: "ltr" | "rtl";
}) {
  return <UiMenu {...props} />;
}

/**
 * The area a right-click, a long press or Shift+F10 opens the menu in. A span,
 * as with Radix, unless `asChild` makes the only child the area.
 */
function ContextMenuTrigger({
  asChild,
  render: renderProp,
  children,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuContextTrigger>> & {
  /** Radix-era: render the only child as the area. */
  asChild?: boolean;
}) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiMenuContextTrigger render={render ?? <span />} {...props}>
      {content}
    </UiMenuContextTrigger>
  );
}

function ContextMenuGroup(
  props: WithClassName<ComponentProps<typeof UiMenuGroup>>
) {
  return <UiMenuGroup {...props} />;
}

/** Radix-era: UI SDK renders the menu in the top layer, in place. Kept as a passthrough. */
function ContextMenuPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function ContextMenuSub(props: ComponentProps<typeof UiMenuSub>) {
  return <UiMenuSub {...props} />;
}

function ContextMenuRadioGroup(
  props: WithClassName<ComponentProps<typeof UiMenuRadioGroup<string>>>
) {
  return <UiMenuRadioGroup<string> {...props} />;
}

const itemClassName =
  "relative flex cursor-default select-none items-center rounded-sm text-sm outline-none data-highlighted:border-y-4 data-highlighted:border-foreground h-8 dark:data-highlighted:border-ring border-dashed data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50";

function ContextMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSubTrigger>> & {
  inset?: boolean;
}) {
  return (
    <UiMenuSubTrigger
      className={cn(
        "flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:border-y-4 data-highlighted:border-foreground h-8 dark:data-highlighted:border-ring border-dashed data-highlighted:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground",
        inset && "pl-8",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRight aria-hidden="true" className="ml-auto size-4" />
    </UiMenuSubTrigger>
  );
}

const POPUP_CLASSES =
  "z-50 m-0 min-w-[8rem] overflow-x-hidden overflow-y-auto rounded-md bg-popover p-1 text-popover-foreground origin-(--transform-origin) transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

function ContextMenuSubContent({
  className,
  avoidCollisions: _avoidCollisions,
  forceMount,
  hideWhenDetached: _hideWhenDetached,
  keepMounted,
  loop: _loop,
  sticky: _sticky,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSubContent>> &
  RadixContentProps) {
  return (
    <UiMenuSubContent
      className={cn(POPUP_CLASSES, "overflow-hidden border shadow-md", className)}
      keepMounted={keepMounted ?? forceMount}
      {...props}
    />
  );
}

function ContextMenuContent({
  className,
  align = "start",
  avoidCollisions: _avoidCollisions,
  forceMount,
  hideWhenDetached: _hideWhenDetached,
  keepMounted,
  loop: _loop,
  // Radix opened the menu 2px right of the pointer.
  side = "right",
  sideOffset = 2,
  sticky: _sticky,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuContent>> & RadixContentProps) {
  return (
    <UiMenuContent
      align={align}
      className={cn(
        POPUP_CLASSES,
        "max-h-(--available-height) border-x-4 border-y-6 border-foreground dark:border-ring",
        "retro",
        className
      )}
      keepMounted={keepMounted ?? forceMount}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function ContextMenuItem({
  className,
  inset,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuItem>> & {
  inset?: boolean;
}) {
  return (
    <UiMenuItem
      className={cn(itemClassName, "px-2 py-1.5", inset && "pl-8", className)}
      {...props}
    />
  );
}

const PIXEL_CHECK_SQUARES = [
  [80, 128],
  [96, 144],
  [112, 160],
  [128, 144],
  [144, 128],
  [160, 112],
  [176, 96],
  [192, 80],
] as const;

/**
 * Radix-era checkbox items had no `value`. UI SDK keeps their state under one,
 * so name them by their text, which stays the same when the menu remounts.
 */
function textValue(children: ReactNode) {
  return Children.toArray(children)
    .filter((child) => typeof child === "string" || typeof child === "number")
    .join("")
    .trim();
}

type CheckboxItemProps = Omit<
  WithClassName<ComponentProps<typeof UiMenuCheckboxItem>>,
  "value"
> & {
  /**
   * UI SDK needs one to keep and report the item's state. Defaults to the
   * item's text: pass one when the children aren't plain text.
   */
  value?: string;
};

/**
 * Closes the menu when chosen, as Radix's did (UI SDK keeps it open by
 * default: pass `closeOnSelect={false}` for that).
 */
function ContextMenuCheckboxItem({
  className,
  children,
  closeOnSelect = true,
  value,
  ...props
}: CheckboxItemProps) {
  const generated = useId();
  return (
    <UiMenuCheckboxItem
      className={cn(itemClassName, "py-1.5 pl-8 pr-2", className)}
      closeOnSelect={closeOnSelect}
      value={value ?? (textValue(children) || generated)}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <UiMenuItemIndicator>
          <svg
            aria-label="check"
            className="size-9"
            fill="currentColor"
            height="50"
            stroke="currentColor"
            strokeWidth="0.25"
            viewBox="0 0 256 256"
            width="50"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>check</title>
            {PIXEL_CHECK_SQUARES.map(([x, y]) => (
              <rect
                height="14"
                key={`${x}-${y}`}
                rx="1"
                transform={`rotate(90 ${x} ${y})`}
                width="14"
                x={x}
                y={y}
              />
            ))}
          </svg>
        </UiMenuItemIndicator>
      </span>
      {children}
    </UiMenuCheckboxItem>
  );
}

/** Closes the menu when chosen, as Radix's did. */
function ContextMenuRadioItem({
  className,
  children,
  closeOnSelect = true,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuRadioItem>>) {
  return (
    <UiMenuRadioItem
      className={cn(itemClassName, "py-1.5 pl-8 pr-2", className)}
      closeOnSelect={closeOnSelect}
      {...props}
    >
      <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
        <UiMenuItemIndicator>
          <Circle className="size-2 fill-current" />
        </UiMenuItemIndicator>
      </span>
      {children}
    </UiMenuRadioItem>
  );
}

/** A heading inside the menu, as Radix's Label: plain text, not a group name. */
function ContextMenuLabel({
  className,
  inset,
  ...props
}: ComponentProps<"div"> & { inset?: boolean }) {
  return (
    <div
      className={cn(
        "px-2 py-1.5 text-sm font-semibold text-foreground",
        inset && "pl-8",
        className
      )}
      data-slot="context-menu-label"
      {...props}
    />
  );
}

function ContextMenuSeparator({
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSeparator>>) {
  return (
    <UiMenuSeparator
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
}

function ContextMenuShortcut({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground",
        className
      )}
      data-slot="context-menu-shortcut"
      {...props}
    />
  );
}

export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
};
