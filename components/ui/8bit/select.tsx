"use client";

/**
 * 8bitcn select. Usage (the install printed it too):
 *
 * import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/8bit/select";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Label htmlFor="theme">Theme</Label>
 * <Select value={theme} onValueChange={setTheme}>
 *   <SelectTrigger id="theme"><SelectValue placeholder="Pick a theme" /></SelectTrigger>
 *   <SelectContent>
 *     <SelectItem value="Light">Light</SelectItem>
 *     <SelectItem value="Dark">Dark</SelectItem>
 *   </SelectContent>
 * </Select>
 *
 * Also exports: SelectFieldLabel, SelectGroup, SelectLabel, SelectScrollDownButton, SelectScrollUpButton, SelectSeparator.
 * - onValueChange(value: string); value "" shows the placeholder. Also defaultValue, open/onOpenChange, name, required, disabled.
 * - The trigger has role combobox and the items role option. SelectFieldLabel inside Select also names it.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/select)
 */

import {
  SelectContent as UiSelectContent,
  SelectGroup as UiSelectGroup,
  SelectGroupLabel as UiSelectGroupLabel,
  SelectItem as UiSelectItem,
  SelectItemIndicator as UiSelectItemIndicator,
  SelectItemText as UiSelectItemText,
  SelectLabel as UiSelectLabel,
  SelectList as UiSelectList,
  Select as UiSelect,
  SelectScrollDownArrow as UiSelectScrollDownArrow,
  SelectScrollUpArrow as UiSelectScrollUpArrow,
  SelectSeparator as UiSelectSeparator,
  SelectTrigger as UiSelectTrigger,
  SelectValue as UiSelectValue,
} from "@ui-sdk/react/select";
import { type VariantProps, cva } from "class-variance-authority";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const inputVariants = cva("", {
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

type FontProps = VariantProps<typeof inputVariants>;

type UiSelectProps = React.ComponentProps<typeof UiSelect<string>>;

export interface BitSelectProps
  extends Omit<
    UiSelectProps,
    "defaultValue" | "multiple" | "onValueChange" | "value"
  > {
  /** Radix-era: `""` (or no value) shows the placeholder. */
  defaultValue?: string;
  /** Radix-era signature: clearing reports `""`; `details` is extra. */
  onValueChange?: (value: string, details?: unknown) => void;
  value?: string;
}

const toUiValue = (value: string | undefined) =>
  value === "" ? null : value;

/**
 * `value`, `defaultValue`, `onValueChange(value)`, `open`, `onOpenChange`,
 * `disabled`, `name` and `required` work as with Radix.
 */
function Select({
  defaultValue,
  onValueChange,
  value,
  ...props
}: BitSelectProps) {
  const uiProps = {
    ...props,
    defaultValue: toUiValue(defaultValue),
    onValueChange: onValueChange
      ? (next: string | null, details: unknown) =>
          onValueChange(next ?? "", details)
      : undefined,
    value: toUiValue(value),
  } as unknown as UiSelectProps;
  return <UiSelect<string> {...uiProps} />;
}

function SelectGroup({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectGroup>, "className"> & {
  className?: string;
}) {
  return <UiSelectGroup className={className} {...props} />;
}

/** Names the select (UI SDK's SelectLabel). For a group's heading, use SelectLabel. */
function SelectFieldLabel({
  className,
  font,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectLabel>, "className"> &
  FontProps & { className?: string }) {
  return (
    <UiSelectLabel
      className={cn(
        "text-sm font-medium leading-none",
        font !== "normal" && "retro",
        className
      )}
      {...props}
    />
  );
}

interface BitSelectValueProps
  extends Omit<
      React.ComponentProps<typeof UiSelectValue>,
      "className" | "placeholder"
    >,
    FontProps {
  className?: string;
  /** Radix-era accepted any node; UI SDK shows text. */
  placeholder?: string | number;
}

function SelectValue({
  className,
  font,
  placeholder,
  ...props
}: BitSelectValueProps) {
  return (
    <UiSelectValue
      placeholder={placeholder === undefined ? undefined : String(placeholder)}
      className={cn(
        "line-clamp-1 flex items-center gap-2",
        font !== "normal" && "retro",
        className
      )}
      {...props}
    />
  );
}

interface BitSelectTriggerProps
  extends Omit<React.ComponentProps<typeof UiSelectTrigger>, "className">,
    FontProps {
  className?: string;
  /** Radix-era size of shadcn's trigger. */
  size?: "default" | "sm";
}

function SelectTrigger({
  children,
  className,
  font,
  size = "default",
  ...props
}: BitSelectTriggerProps) {
  return (
    <div
      className={cn(
        "relative border-y-6 border-foreground dark:border-ring",
        className,
        font !== "normal" && "retro"
      )}
    >
      <UiSelectTrigger
        className={cn(
          "border-input data-placeholder:text-muted-foreground [&_svg:not([class*='text-'])]:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 dark:hover:bg-input/50 flex w-fit items-center justify-between gap-2 rounded-md border bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 data-[size=default]:h-9 data-[size=sm]:h-8 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          "rounded-none ring-0 w-full border-0",
          className
        )}
        data-size={size}
        {...props}
      >
        {children as React.ReactNode}
        <ChevronDownIcon aria-hidden="true" className="size-4 opacity-50" />
      </UiSelectTrigger>

      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </div>
  );
}

export interface BitSelectContentProps
  extends Omit<React.ComponentProps<typeof UiSelectContent>, "className">,
    FontProps {
  className?: string;
  /** Radix-era; UI SDK always positions the list against the trigger. */
  position?: "popper" | "item-aligned";
}

function SelectContent({
  className,
  children,
  font,
  position: _position,
  alignOffset = -4,
  sideOffset = 7,
  ...props
}: BitSelectContentProps) {
  return (
    <UiSelectContent
      className={cn(
        "bg-popover text-popover-foreground relative z-50 m-0 max-h-(--available-height) min-w-[max(8rem,calc(var(--anchor-width)+8px))] overflow-x-hidden overflow-y-auto rounded-md border p-0 shadow-md transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
        font !== "normal" && "retro",
        className,
        "rounded-none border-4 border-foreground dark:border-ring"
      )}
      alignOffset={alignOffset}
      sideOffset={sideOffset}
      {...props}
    >
      <UiSelectScrollUpArrow />
      <UiSelectList className="p-1">{children}</UiSelectList>
      <UiSelectScrollDownArrow />
    </UiSelectContent>
  );
}

/** A group's heading, as with Radix. UI SDK calls it SelectGroupLabel. */
function SelectLabel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectGroupLabel>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectGroupLabel
      className={cn("text-muted-foreground px-2 py-1.5 text-xs", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectItem<string>>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectItem<string>
      className={cn(
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
        "rounded-none border-y-3 border-dashed border-ring/0 hover:border-foreground dark:hover:border-ring"
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <UiSelectItemIndicator>
          <CheckIcon className="size-4" />
        </UiSelectItemIndicator>
      </span>
      <UiSelectItemText>{children as React.ReactNode}</UiSelectItemText>
    </UiSelectItem>
  );
}

function SelectSeparator({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectSeparator>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectSeparator
      className={cn("bg-border pointer-events-none -mx-1 my-1 h-px", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectScrollUpArrow>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectScrollUpArrow
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    />
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiSelectScrollDownArrow>, "className"> & {
  className?: string;
}) {
  return (
    <UiSelectScrollDownArrow
      className={cn("flex cursor-default items-center justify-center py-1", className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectContent,
  SelectFieldLabel,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
