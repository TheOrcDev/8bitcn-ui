"use client";

/**
 * 8bitcn button-group. Usage (the install printed it too):
 *
 * import { ButtonGroup } from "@/components/ui/8bit/button-group";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <ButtonGroup aria-label="Game actions">
 *   <Button type="button" onClick={save}>Save</Button>
 *   <Button type="button" onClick={load}>Load</Button>
 * </ButtonGroup>
 *
 * Also exports: ButtonGroupSeparator, ButtonGroupText.
 * - The group is a toolbar (role toolbar, aria-label names it): 8bit Buttons placed directly in it become one tab stop with arrow keys between them. orientation: horizontal | vertical.
 * - A Button with asChild (a link) stays as it is. ButtonGroupSeparator and ButtonGroupText go between the buttons.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/button-group)
 */

import { Button as UiButton } from "@ui-sdk/react/button";
import { Toolbar, ToolbarButton } from "@ui-sdk/react/toolbar";
import { type VariantProps, cva } from "class-variance-authority";
import { Children, cloneElement, isValidElement } from "react";
import type * as React from "react";

import { type BitButtonProps, Button } from "@/components/ui/8bit/button";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

// The layout the Radix version got from shadcn's button-group, kept inline so
// the item no longer needs the shadcn `button-group` registry dependency.
export const buttonGroupVariants = cva(
  "flex w-fit items-stretch has-[>[data-slot=button-group]]:gap-2 [&>*]:focus-visible:relative [&>*]:focus-visible:z-10 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-md [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          "[&>*:not(:first-child)]:rounded-l-none [&>*:not(:first-child)]:border-l-0 [&>*:not(:last-child)]:rounded-r-none",
        vertical:
          "flex-col [&>*:not(:first-child)]:rounded-t-none [&>*:not(:first-child)]:border-t-0 [&>*:not(:last-child)]:rounded-b-none",
      },
    },
    defaultVariants: {
      orientation: "horizontal",
    },
  }
);

// ─── ButtonGroup ──────────────────────────────────────────────────────────────

export type BitButtonGroupProps = Omit<
  React.ComponentProps<typeof Toolbar>,
  "children" | "className" | "orientation"
> &
  VariantProps<typeof buttonGroupVariants> & {
    children?: React.ReactNode;
    className?: string;
  };

const toolbarItem = <ToolbarButton />;

type RenderedButtonProps = React.ComponentProps<typeof UiButton> & {
  "data-size"?: string;
  "data-variant"?: string;
};

function isRenderedBitButton(
  child: React.ReactElement
): child is React.ReactElement<RenderedButtonProps> {
  const props = child.props as RenderedButtonProps;
  return (
    child.type === UiButton ||
    (props["data-variant"] !== undefined && props["data-size"] !== undefined)
  );
}

/**
 * 8-bit Buttons placed straight in the group render as UI SDK toolbar items:
 * they keep their look, and the group becomes one tab stop with arrow keys
 * between its buttons. A Button that already renders another element
 * (`asChild`) stays as it is.
 */
function joinToolbar(children: React.ReactNode) {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) {
      return child;
    }
    // Rendered from a client component: still an 8bit Button element.
    if (child.type === Button) {
      const props = child.props as BitButtonProps;
      return props.asChild
        ? child
        : cloneElement(child as React.ReactElement<BitButtonProps>, {
            asChild: true,
            children: <ToolbarButton>{props.children}</ToolbarButton>,
          });
    }
    // Rendered on the server (MDX, server components): the 8bit Button
    // arrives as the UI SDK Button it rendered, behind a lazy client
    // reference, so it's known by the data attributes it always sets.
    if (isRenderedBitButton(child)) {
      return child.props.render
        ? child
        : cloneElement(child, { render: toolbarItem });
    }
    return child;
  });
}

/**
 * 8-bit ButtonGroup: a UI SDK toolbar with a shared retro pixelated border
 * around the whole group.
 *
 * API matches shadcn: `orientation`, `data-slot="button-group"`, and
 * `aria-label` names the group. Child button sizing and layout are handled
 * via CSS child selectors in `buttonGroupVariants`, identical to shadcn.
 */
function ButtonGroup({
  className,
  orientation = "horizontal",
  children,
  ...props
}: BitButtonGroupProps) {
  return (
    <div
      className={cn(
        "relative inline-flex",
        orientation === "vertical" ? "flex-col" : "flex-row"
      )}
    >
      {/* Shared outer pixelated border */}
      {/* Top */}
      <div className="absolute -top-1.5 left-1.5 right-1.5 h-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      {/* Bottom */}
      <div className="absolute -bottom-1.5 left-1.5 right-1.5 h-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      {/* Left */}
      <div className="absolute -left-1.5 top-1.5 bottom-1.5 w-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      {/* Right */}
      <div className="absolute -right-1.5 top-1.5 bottom-1.5 w-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      {/* Corners */}
      <div className="absolute top-0 left-0 size-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      <div className="absolute top-0 right-0 size-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      <div className="absolute bottom-0 left-0 size-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />
      <div className="absolute bottom-0 right-0 size-1.5 bg-foreground dark:bg-ring pointer-events-none z-10" />

      <Toolbar
        className={cn(
          buttonGroupVariants({ orientation }),
          // The group draws one shared border, so the per-button pixel borders
          // would double it up on the outer edges and paint across every
          // junction.
          "[&_[data-pixel-border]]:before:hidden [&_[data-pixel-border]]:after:hidden [&_[data-pixel-border]]:[--tw-ring-offset-shadow:0_0_#0000]",
          className
        )}
        data-slot="button-group"
        orientation={orientation ?? "horizontal"}
        {...props}
      >
        {joinToolbar(children)}
      </Toolbar>
    </div>
  );
}

// ─── ButtonGroupSeparator ────────────────────────────────────────────────────

export type BitButtonGroupSeparatorProps = React.ComponentProps<"div"> & {
  orientation?: "horizontal" | "vertical";
};

/**
 * 8-bit ButtonGroupSeparator renders a solid pixel divider between items.
 * Defaults to `orientation="vertical"` for use inside a horizontal ButtonGroup.
 *
 * This deliberately does not reuse the 8-bit Separator: that one paints a
 * dashed pattern whose transparent segments would expose the page background
 * through the group, reading as gaps between the buttons. It is also sized to
 * the same 6px grid as the group's border rather than the Separator's 2px.
 */
function ButtonGroupSeparator({
  className,
  orientation = "vertical",
  ...props
}: BitButtonGroupSeparatorProps) {
  return (
    <div
      aria-orientation={orientation}
      className={cn(
        "shrink-0 self-stretch bg-foreground dark:bg-ring",
        orientation === "vertical" ? "w-1.5" : "h-1.5",
        className
      )}
      data-orientation={orientation}
      data-slot="button-group-separator"
      role="separator"
      {...props}
    />
  );
}

// ─── ButtonGroupText ─────────────────────────────────────────────────────────

export type BitButtonGroupTextProps = React.ComponentProps<"div"> & {
  asChild?: boolean;
};

/**
 * 8-bit ButtonGroupText renders a retro-styled text label inside a ButtonGroup.
 * Useful for split-button patterns (e.g. a label prefix before action buttons).
 */
function ButtonGroupText({
  asChild = false,
  children,
  className,
  ...props
}: BitButtonGroupTextProps) {
  const textClassName = cn(
    "flex items-center gap-2 rounded-md border bg-muted px-4 text-sm font-medium shadow-xs [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
    "rounded-none border-none retro",
    className
  );
  const child = asChild ? Children.only(children) : null;

  // Radix-era `asChild`: the only child becomes the text element.
  if (isValidElement<{ className?: string }>(child)) {
    return cloneElement(child, {
      ...props,
      className: cn(textClassName, child.props.className),
    });
  }

  return (
    <div className={textClassName} {...props}>
      {children}
    </div>
  );
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText };
