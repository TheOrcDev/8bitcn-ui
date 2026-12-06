"use client";

/**
 * 8bitcn menubar. Usage (the install printed it too):
 *
 * import { Menubar, MenubarMenu, MenubarTrigger, MenubarContent, MenubarItem, MenubarShortcut } from "@/components/ui/8bit/menubar";
 *
 * <Menubar>
 *   <MenubarMenu>
 *     <MenubarTrigger>File</MenubarTrigger>
 *     <MenubarContent>
 *       <MenubarItem onSelect={newGame}>New game <MenubarShortcut>Ctrl+N</MenubarShortcut></MenubarItem>
 *       <MenubarItem onSelect={quit}>Quit</MenubarItem>
 *     </MenubarContent>
 *   </MenubarMenu>
 * </Menubar>
 *
 * Also exports: MenubarSeparator, MenubarLabel, MenubarCheckboxItem, MenubarRadioGroup, MenubarRadioItem, MenubarPortal, MenubarSubContent, MenubarSubTrigger, MenubarGroup, MenubarSub.
 * - Menubar takes loop, disabled, modal, orientation. Each MenubarMenu takes open/defaultOpen/onOpenChange(open); Radix's value/onValueChange on Menubar and MenubarMenu are ignored.
 * - MenubarCheckboxItem (checked/onCheckedChange) and MenubarRadioItem (inside MenubarRadioGroup) close the menu on select; closeOnSelect={false} keeps it open. The bar has role menubar.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/menubar)
 */

import {
  MenuCheckboxItem as UiMenuCheckboxItem,
  MenuContent as UiMenuContent,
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
  MenuTrigger as UiMenuTrigger,
} from "@ui-sdk/react/menu";
import { Menubar as UiMenubar } from "@ui-sdk/react/menubar";
import { cva } from "class-variance-authority";
import { Circle } from "lucide-react";
import { Children, type ComponentProps, type ReactNode, useId } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const menubarVariants = cva("", {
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
  /** Radix-only, dropped: set `loop` on Menubar instead. */
  loop?: boolean;
  /** Radix-only, dropped. */
  sticky?: "partial" | "always";
}

/** `open`, `defaultOpen` and `onOpenChange(open)` work per menu. */
function MenubarMenu({
  value: _value,
  ...props
}: ComponentProps<typeof UiMenu> & {
  /** Radix-only, dropped: control each menu's `open` instead. */
  value?: string;
}) {
  return <UiMenu {...props} />;
}

function MenubarGroup(
  props: WithClassName<ComponentProps<typeof UiMenuGroup>>
) {
  return <UiMenuGroup {...props} />;
}

/** Radix-era: UI SDK renders menus in the top layer, in place. Kept as a passthrough. */
function MenubarPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function MenubarRadioGroup(
  props: WithClassName<ComponentProps<typeof UiMenuRadioGroup<string>>>
) {
  return <UiMenuRadioGroup<string> {...props} />;
}

function MenubarSub(props: ComponentProps<typeof UiMenuSub>) {
  return <UiMenuSub data-slot="menubar-sub" {...props} />;
}

type MenubarProps = WithClassName<ComponentProps<typeof UiMenubar>> & {
  /** Radix-only, dropped: UI SDK reads the page's direction. */
  dir?: "ltr" | "rtl";
  /** Radix-only, dropped: control each MenubarMenu's `open` instead. */
  value?: string;
  /** Radix-only, dropped. */
  defaultValue?: string;
  /** Radix-only, dropped: use each MenubarMenu's `onOpenChange`. */
  onValueChange?: (value: string) => void;
};

/** `loop`, `modal`, `disabled` and `orientation` work as UI SDK's. */
function Menubar({
  className,
  dir: _dir,
  value: _value,
  defaultValue: _defaultValue,
  onValueChange: _onValueChange,
  ...props
}: MenubarProps) {
  return (
    <div
      className={cn(
        "relative border-y-6 border-foreground dark:border-ring !p-0",
        menubarVariants({ font: "retro" }),
        className
      )}
    >
      <UiMenubar
        className={cn(
          "flex h-10 items-center space-x-1 bg-background p-1",
          className
        )}
        {...props}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </div>
  );
}

function MenubarTrigger({
  asChild,
  render: renderProp,
  children,
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuTrigger>> & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
}) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiMenuTrigger
      className={cn(
        "flex cursor-default select-none items-center rounded-sm px-3 py-1.5 text-sm font-medium outline-none focus:border-y-4 focus:border-foreground focus:dark:border-ring focus:border-dashed focus:text-accent-foreground data-open:border-b-4 data-open:border-foreground dark:data-open:border-ring data-open:text-accent-foreground data-open:border-dashed border-b-4 border-transparent pt-2",
        className
      )}
      render={render}
      {...props}
    >
      {content}
    </UiMenuTrigger>
  );
}

const itemClassName =
  "relative flex cursor-default select-none items-center rounded-sm text-sm outline-none h-9 data-highlighted:border-y-4 data-highlighted:border-foreground dark:data-highlighted:border-ring data-highlighted:border-dashed data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50";

const CHEVRON_SQUARES = [
  [128, 136],
  [112, 152],
  [96, 72],
  [96, 168],
  [144, 120],
  [128, 104],
  [112, 88],
] as const;

function MenubarSubTrigger({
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
        "flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none h-10 data-highlighted:border-y-4 data-highlighted:border-foreground dark:data-highlighted:border-ring data-highlighted:border-dashed data-highlighted:text-accent-foreground data-open:border-y-4 data-open:border-foreground dark:data-open:border-ring data-open:text-accent-foreground data-open:border-dashed",
        inset && "pl-8",
        className
      )}
      {...props}
    >
      {children}
      <svg
        aria-hidden="true"
        className="size-7 ml-auto"
        fill="currentColor"
        height="50"
        stroke="currentColor"
        strokeWidth="0.25"
        viewBox="0 0 256 256"
        width="50"
        xmlns="http://www.w3.org/2000/svg"
      >
        {CHEVRON_SQUARES.map(([x, y]) => (
          <rect height="14" key={`${x}-${y}`} rx="1" width="14" x={x} y={y} />
        ))}
      </svg>
    </UiMenuSubTrigger>
  );
}

const POPUP_CLASSES =
  "z-50 m-0 overflow-hidden rounded-md border-6 border-foreground dark:border-ring bg-popover p-1 text-popover-foreground origin-(--transform-origin) transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

function MenubarSubContent({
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
      className={cn(POPUP_CLASSES, "min-w-[8rem]", className)}
      keepMounted={keepMounted ?? forceMount}
      {...props}
    />
  );
}

function MenubarContent({
  className,
  align = "start",
  alignOffset = -4,
  avoidCollisions: _avoidCollisions,
  forceMount,
  hideWhenDetached: _hideWhenDetached,
  keepMounted,
  loop: _loop,
  // Radix's 8px plus the old `mt-1`, which the popup's margin reset removes.
  sideOffset = 12,
  sticky: _sticky,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuContent>> & RadixContentProps) {
  return (
    <UiMenuContent
      align={align}
      alignOffset={alignOffset}
      className={cn(
        POPUP_CLASSES,
        "min-w-[12rem] shadow-md",
        menubarVariants({ font: "retro" }),
        className
      )}
      keepMounted={keepMounted ?? forceMount}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

function MenubarItem({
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

const CHECK_SQUARES = [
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
function MenubarCheckboxItem({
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
            aria-hidden="true"
            className="size-7"
            fill="currentColor"
            height="50"
            stroke="currentColor"
            strokeWidth="0.25"
            viewBox="0 0 256 256"
            width="50"
            xmlns="http://www.w3.org/2000/svg"
          >
            {CHECK_SQUARES.map(([x, y]) => (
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
function MenubarRadioItem({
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
          <Circle className="h-2 w-2 fill-current" />
        </UiMenuItemIndicator>
      </span>
      {children}
    </UiMenuRadioItem>
  );
}

/** A heading inside the menu, as Radix's Label: plain text, not a group name. */
function MenubarLabel({
  className,
  inset,
  ...props
}: ComponentProps<"div"> & { inset?: boolean }) {
  return (
    <div
      className={cn(
        "px-2 py-1.5 text-sm font-semibold",
        inset && "pl-8",
        className
      )}
      data-slot="menubar-label"
      {...props}
    />
  );
}

function MenubarSeparator({
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSeparator>>) {
  return (
    <UiMenuSeparator
      className={cn("-mx-1 my-1 h-px bg-muted", className)}
      {...props}
    />
  );
}

function MenubarShortcut({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground",
        className
      )}
      data-slot="menubar-shortcut"
      {...props}
    />
  );
}

export {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarSeparator,
  MenubarLabel,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarPortal,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarGroup,
  MenubarSub,
  MenubarShortcut,
};
