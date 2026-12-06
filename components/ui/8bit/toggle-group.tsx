"use client";

/**
 * 8bitcn toggle-group. Usage (the install printed it too):
 *
 * import { ToggleGroup, ToggleGroupItem } from "@/components/ui/8bit/toggle-group";
 *
 * <ToggleGroup type="single" value={align} onValueChange={setAlign} aria-label="Text alignment">
 *   <ToggleGroupItem value="left">Left</ToggleGroupItem>
 *   <ToggleGroupItem value="center">Center</ToggleGroupItem>
 *   <ToggleGroupItem value="right">Right</ToggleGroupItem>
 * </ToggleGroup>
 *
 * - type is required. single: value is a string, onValueChange(value: string) reports "" when nothing is pressed, items have role radio. multiple: value is string[], onValueChange(value: string[]), items are aria-pressed buttons.
 * - Also defaultValue, disabled, orientation, loop. size and variant on the group style every item. dir and rovingFocus are ignored.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/toggle-group)
 */

import {
  SegmentedControlItem,
  SegmentedControl as UiSegmentedControl,
} from "@ui-sdk/react/segmented-control";
import {
  Toggle as UiToggle,
  ToggleGroup as UiToggleGroup,
} from "@ui-sdk/react/toggle";
import { type VariantProps, cva } from "class-variance-authority";
import { createContext, useContext } from "react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const toggleGroupVariants = cva("", {
  variants: {
    font: { normal: "", retro: "retro" },
    variant: {
      default: "bg-transparent",
      outline:
        "bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground",
    },
    size: {
      default: "h-9 px-2 min-w-9",
      sm: "h-4 px-1.5 min-w-4",
      lg: "h-10 px-2.5 min-w-10",
    },
  },
  defaultVariants: { variant: "default", font: "retro", size: "default" },
});

// The base look the Radix version got from shadcn's toggle, kept inline so
// the item no longer needs the shadcn `toggle-group` registry dependency.
const baseToggleVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors hover:bg-muted hover:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 data-pressed:bg-accent data-pressed:text-accent-foreground data-checked:bg-accent data-checked:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-sm hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-2 min-w-9",
        sm: "h-8 px-1.5 min-w-8",
        lg: "h-10 px-2.5 min-w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

type ToggleGroupStyle = Pick<
  VariantProps<typeof toggleGroupVariants>,
  "size" | "variant"
> & { type: "single" | "multiple" };

const ToggleGroupContext = createContext<ToggleGroupStyle>({
  size: "default",
  type: "multiple",
  variant: "default",
});

type UiToggleGroupProps = React.ComponentProps<typeof UiToggleGroup<string>>;
type UiSegmentedControlProps = React.ComponentProps<
  typeof UiSegmentedControl<string>
>;

interface ToggleGroupBaseProps
  extends Omit<
      UiToggleGroupProps,
      | "children"
      | "className"
      | "defaultValue"
      | "multiple"
      | "onValueChange"
      | "value"
    >,
    VariantProps<typeof toggleGroupVariants> {
  children?: React.ReactNode;
  className?: string;
  /** Radix-era; arrow keys follow the reading direction. */
  dir?: "ltr" | "rtl";
  /** Radix-era; UI SDK always moves focus with the arrow keys. */
  rovingFocus?: boolean;
}

interface ToggleGroupSingleProps extends ToggleGroupBaseProps {
  defaultValue?: string;
  /** Radix-era signature: nothing pressed reports `""`. */
  onValueChange?: (value: string, details?: unknown) => void;
  type: "single";
  value?: string;
}

interface ToggleGroupMultipleProps extends ToggleGroupBaseProps {
  defaultValue?: string[];
  onValueChange?: (value: string[], details?: unknown) => void;
  type: "multiple";
  value?: string[];
}

export type BitToggleGroupProps =
  | ToggleGroupSingleProps
  | ToggleGroupMultipleProps;

/**
 * `type`, `value`, `defaultValue`, `onValueChange(value)`, `disabled`,
 * `orientation` and `loop` work as with Radix. A single group is a UI SDK
 * segmented control (one value, like Radix's radio items) and reports a
 * string; a multiple group is a UI SDK toggle group and reports a list.
 */
function ToggleGroup(props: BitToggleGroupProps) {
  const {
    children,
    className,
    dir: _dir,
    font,
    rovingFocus: _rovingFocus,
    size,
    type,
    variant,
    ...rest
  } = props;
  const groupClassName = cn(
    "flex items-center justify-center gap-1",
    "gap-3",
    className,
    font !== "normal" && "retro"
  );
  const items = (
    <ToggleGroupContext.Provider value={{ size, type, variant }}>
      {children}
    </ToggleGroupContext.Provider>
  );

  if (props.type === "multiple") {
    const { defaultValue, onValueChange, value, ...groupProps } =
      rest as Omit<ToggleGroupMultipleProps, "type">;
    return (
      <UiToggleGroup<string>
        {...(groupProps as Omit<UiToggleGroupProps, "multiple">)}
        className={groupClassName}
        defaultValue={defaultValue}
        multiple
        onValueChange={onValueChange}
        value={value}
      >
        {items}
      </UiToggleGroup>
    );
  }

  const { defaultValue, onValueChange, value, ...groupProps } = rest as Omit<
    ToggleGroupSingleProps,
    "type"
  >;
  const toUiValue = (next: string | undefined) =>
    next === "" ? null : next;
  return (
    <UiSegmentedControl<string>
      {...(groupProps as UiSegmentedControlProps)}
      className={groupClassName}
      defaultValue={toUiValue(defaultValue)}
      onValueChange={
        onValueChange
          ? (next: string | null, details: unknown) =>
              onValueChange(next ?? "", details)
          : undefined
      }
      value={toUiValue(value)}
    >
      {items}
    </UiSegmentedControl>
  );
}

export interface BitToggleGroupItemProps
  extends Omit<
      React.ComponentProps<typeof UiToggle>,
      "children" | "className" | "value"
    >,
    VariantProps<typeof toggleGroupVariants> {
  children?: React.ReactNode;
  className?: string;
  value: string;
}

function ToggleGroupItem({
  children,
  className,
  font,
  size,
  variant,
  ...props
}: BitToggleGroupItemProps) {
  const context = useContext(ToggleGroupContext);
  const itemClassName = cn(
    baseToggleVariants({
      variant: context.variant || variant,
      size: context.size || size,
    }),
    "relative transition-transform active:translate-x-1 active:translate-y-1",
    className,
    font !== "normal" && "retro"
  );
  const content = (
    <>
      {children}
      {variant === "outline" && (
        <>
          <span
            className="absolute inset-0 -my-1.5 border-y-6 border-foreground dark:border-ring pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute inset-0 -mx-1.5 border-x-6 border-foreground dark:border-ring pointer-events-none"
            aria-hidden="true"
          />
        </>
      )}
    </>
  );

  if (context.type === "single") {
    const { disabled, value, ...itemProps } = props;
    return (
      <SegmentedControlItem
        {...(itemProps as Omit<
          React.ComponentProps<typeof SegmentedControlItem>,
          "className" | "value"
        >)}
        className={itemClassName}
        disabled={disabled}
        value={value}
      >
        {content}
      </SegmentedControlItem>
    );
  }

  return (
    <UiToggle {...props} className={itemClassName}>
      {content}
    </UiToggle>
  );
}

export { ToggleGroup, ToggleGroupItem };
