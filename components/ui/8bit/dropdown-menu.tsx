"use client";

/**
 * 8bitcn dropdown-menu. Usage (the install printed it too):
 *
 * import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/8bit/dropdown-menu";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <DropdownMenu>
 *   <DropdownMenuTrigger asChild><Button>Account</Button></DropdownMenuTrigger>
 *   <DropdownMenuContent>
 *     <DropdownMenuLabel>My account</DropdownMenuLabel>
 *     <DropdownMenuItem onSelect={() => setAction("Profile")}>Profile</DropdownMenuItem>
 *     <DropdownMenuSeparator />
 *     <DropdownMenuItem variant="destructive" onSelect={signOut}>Sign out</DropdownMenuItem>
 *   </DropdownMenuContent>
 * </DropdownMenu>
 *
 * Also exports: DropdownMenuPortal, DropdownMenuGroup, DropdownMenuCheckboxItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent.
 * - An item runs onSelect and closes the menu. DropdownMenuCheckboxItem (checked/onCheckedChange) and DropdownMenuRadioGroup/RadioItem (value/onValueChange) close it too.
 * - Menu items have role menuitem.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/dropdown-menu)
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
import { type VariantProps, cva } from "class-variance-authority";
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react";
import {
  Children,
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  use,
  useId,
  useRef,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

/** Radix-era shape: a plain `className` and plain `children`. */
type WithClassName<T> = Omit<T, "children" | "className"> & {
  children?: ReactNode;
  className?: string;
};

/**
 * The trigger, for the content's `finalFocus`: Escape returns focus to it even
 * when the menu was opened without focusing it first, as with Radix.
 */
const TriggerRefContext = createContext<RefObject<HTMLButtonElement | null>>({
  current: null,
});

/** `open`, `defaultOpen`, `onOpenChange(open)` and `modal` work as with Radix. */
function DropdownMenu({
  dir: _dir,
  ...props
}: ComponentProps<typeof UiMenu> & {
  /** Radix-only, dropped: UI SDK reads the page's direction. */
  dir?: "ltr" | "rtl";
}) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  return (
    <TriggerRefContext.Provider value={triggerRef}>
      <UiMenu {...props} />
    </TriggerRefContext.Provider>
  );
}

/** Radix-era: UI SDK renders the menu in the top layer, in place. Kept as a passthrough. */
function DropdownMenuPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

function DropdownMenuTrigger({
  asChild,
  render: renderProp,
  children,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuTrigger>> & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
}) {
  const triggerRef = use(TriggerRefContext);
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiMenuTrigger ref={triggerRef} render={render} {...props}>
      {content}
    </UiMenuTrigger>
  );
}

function DropdownMenuGroup(
  props: WithClassName<ComponentProps<typeof UiMenuGroup>>
) {
  return <UiMenuGroup {...props} />;
}

/** A heading inside the menu, as Radix's Label: plain text, not a group name. */
function DropdownMenuLabel({
  className,
  inset,
  ...props
}: ComponentProps<"div"> & { inset?: boolean }) {
  return (
    <div
      className={cn("px-2 py-1.5 text-sm font-medium data-[inset]:pl-8", className)}
      data-inset={inset}
      data-slot="dropdown-menu-label"
      {...props}
    />
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSeparator>>) {
  return (
    <UiMenuSeparator
      className={cn("bg-border -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function DropdownMenuShortcut({
  className,
  ...props
}: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "text-muted-foreground ml-auto text-xs tracking-widest",
        className
      )}
      data-slot="dropdown-menu-shortcut"
      {...props}
    />
  );
}

function DropdownMenuSub(props: ComponentProps<typeof UiMenuSub>) {
  return <UiMenuSub {...props} />;
}

const itemBaseClassName =
  "data-highlighted:bg-accent data-highlighted:text-accent-foreground relative flex cursor-default items-center gap-2 rounded-sm text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const itemPixelClassName =
  "data-highlighted:bg-transparent hover:bg-transparent active:bg-transparent rounded-none border-dashed border-y-3 border-transparent data-highlighted:border-foreground hover:border-foreground dark:data-highlighted:border-ring bg-transparent";

type ItemProps = WithClassName<ComponentProps<typeof UiMenuItem>>;

function DropdownMenuSubTrigger({
  className,
  children,
  inset,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuSubTrigger>> & {
  inset?: boolean;
}) {
  return (
    <UiMenuSubTrigger
      className={cn(
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground flex cursor-default items-center rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-[inset]:pl-8",
        "data-highlighted:bg-transparent hover:bg-transparent active:bg-transparent rounded-none border-dashed border-y-4 border-transparent data-highlighted:border-foreground hover:border-foreground dark:data-highlighted:border-ring bg-transparent data-open:bg-transparent data-open:border-foreground dark:data-open:border-ring",
        className
      )}
      data-inset={inset}
      {...props}
    >
      {children}
      <ChevronRightIcon aria-hidden="true" className="ml-auto size-4" />
    </UiMenuSubTrigger>
  );
}

function DropdownMenuItem({
  className,
  children,
  destructive,
  inset,
  variant = "default",
  ...props
}: ItemProps & {
  inset?: boolean;
  /** Radix-era name of `destructive`. */
  variant?: "default" | "destructive";
}) {
  return (
    <UiMenuItem
      className={cn(
        itemBaseClassName,
        "data-[variant=destructive]:text-destructive data-[variant=destructive]:data-highlighted:bg-destructive/10 dark:data-[variant=destructive]:data-highlighted:bg-destructive/20 data-[variant=destructive]:data-highlighted:text-destructive data-[variant=destructive]:*:[svg]:!text-destructive [&_svg:not([class*='text-'])]:text-muted-foreground px-2 py-1.5 data-[inset]:pl-8",
        itemPixelClassName,
        className
      )}
      data-inset={inset}
      data-variant={destructive ? "destructive" : variant}
      destructive={destructive ?? variant === "destructive"}
      {...props}
    >
      {children}
    </UiMenuItem>
  );
}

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
function DropdownMenuCheckboxItem({
  className,
  children,
  closeOnSelect = true,
  value,
  ...props
}: CheckboxItemProps) {
  const generated = useId();
  return (
    <UiMenuCheckboxItem
      className={cn(itemBaseClassName, "py-1.5 pr-2 pl-8", className)}
      closeOnSelect={closeOnSelect}
      value={value ?? (textValue(children) || generated)}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <UiMenuItemIndicator>
          <CheckIcon className="size-4" />
        </UiMenuItemIndicator>
      </span>
      {children}
    </UiMenuCheckboxItem>
  );
}

function DropdownMenuRadioGroup(
  props: WithClassName<ComponentProps<typeof UiMenuRadioGroup<string>>>
) {
  return <UiMenuRadioGroup<string> {...props} />;
}

/** Closes the menu when chosen, as Radix's did. */
function DropdownMenuRadioItem({
  className,
  children,
  closeOnSelect = true,
  ...props
}: WithClassName<ComponentProps<typeof UiMenuRadioItem>>) {
  return (
    <UiMenuRadioItem
      className={cn(itemBaseClassName, "py-1.5 pr-2 pl-8", className)}
      closeOnSelect={closeOnSelect}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <UiMenuItemIndicator>
          <CircleIcon className="size-2 fill-current" />
        </UiMenuItemIndicator>
      </span>
      {children}
    </UiMenuRadioItem>
  );
}

/**
 * The popup itself stays a bare, positioned box, like Radix's popper wrapper:
 * the pixel borders hang outside it, where the styled box's overflow can't
 * clip them. `className` goes on the styled box inside.
 */
const POPUP_CLASSES =
  "z-50 m-0 overflow-visible border-0 bg-transparent p-0 origin-(--transform-origin) transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

export const dropDownVariants = cva("", {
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

/** Radix-only content props that UI SDK has no use for. */
interface RadixContentProps {
  /** Radix-era name of `keepMounted`. */
  forceMount?: boolean;
  /** Radix-only, dropped: UI SDK always flips away from edges. */
  avoidCollisions?: boolean;
  /** Radix-only, dropped. */
  sticky?: "partial" | "always";
  /** Radix-only, dropped. */
  hideWhenDetached?: boolean;
  /** Radix-only, dropped: set `loop` on DropdownMenu instead. */
  loop?: boolean;
}

export interface BitDropownMenuSubContentProps
  extends WithClassName<ComponentProps<typeof UiMenuSubContent>>,
    RadixContentProps,
    VariantProps<typeof dropDownVariants> {}

function DropdownMenuSubContent({
  children,
  className,
  font,
  avoidCollisions: _avoidCollisions,
  forceMount,
  hideWhenDetached: _hideWhenDetached,
  keepMounted,
  loop: _loop,
  sticky: _sticky,
  ...props
}: BitDropownMenuSubContentProps) {
  return (
    <UiMenuSubContent
      {...props}
      className={POPUP_CLASSES}
      keepMounted={keepMounted ?? forceMount}
    >
      <div
        className={cn(
          "bg-popover text-popover-foreground min-w-[8rem] overflow-hidden rounded-md border p-1 shadow-lg",
          "bg-popover",
          font !== "normal" && "retro",
          className
        )}
      >
        {children}
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </UiMenuSubContent>
  );
}

export interface BitDropownMenuContentProps
  extends WithClassName<ComponentProps<typeof UiMenuContent>>,
    RadixContentProps,
    VariantProps<typeof dropDownVariants> {}

function DropdownMenuContent({
  children,
  font,
  className,
  align = "center",
  avoidCollisions: _avoidCollisions,
  finalFocus,
  forceMount,
  hideWhenDetached: _hideWhenDetached,
  keepMounted,
  loop: _loop,
  sideOffset = 4,
  sticky: _sticky,
  ...props
}: BitDropownMenuContentProps) {
  const triggerRef = use(TriggerRefContext);
  return (
    <UiMenuContent
      align={align}
      className={POPUP_CLASSES}
      finalFocus={finalFocus ?? (() => triggerRef.current)}
      keepMounted={keepMounted ?? forceMount}
      sideOffset={sideOffset}
      {...props}
    >
      <div
        className={cn(
          "bg-popover text-popover-foreground max-h-(--available-height) min-w-[8rem] overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md",
          "mt-1 py-2",
          font !== "normal" && "retro",
          className
        )}
      >
        {children}
      </div>

      <div
        aria-hidden="true"
        className="mt-2.5 absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="mt-1 absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </UiMenuContent>
  );
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
