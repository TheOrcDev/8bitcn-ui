"use client";

/**
 * 8bitcn popover. Usage (the install printed it too):
 *
 * import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/8bit/popover";
 * import { Button } from "@/components/ui/8bit/button";
 * import { Input } from "@/components/ui/8bit/input";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Popover open={open} onOpenChange={setOpen}>
 *   <PopoverTrigger asChild><Button>Filters</Button></PopoverTrigger>
 *   <PopoverContent>
 *     <Label htmlFor="min">Min level</Label>
 *     <Input id="min" type="number" />
 *   </PopoverContent>
 * </Popover>
 *
 * Also exports: PopoverAnchor.
 * - open/defaultOpen/onOpenChange(open) and modal. PopoverContent takes side, align (default center) and sideOffset.
 * - PopoverAnchor positions the content against another element instead of the trigger.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/popover)
 */

import {
  PopoverContent as UiPopoverContent,
  Popover as UiPopover,
  PopoverTrigger as UiPopoverTrigger,
} from "@ui-sdk/react/popover";
import { type VariantProps, cva } from "class-variance-authority";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  use,
  useMemo,
  useState,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

interface AnchorContextValue {
  anchor: Element | null;
  setAnchor: (element: Element | null) => void;
}

/** Radix-era PopoverAnchor hands its element to the content's `anchor`. */
const AnchorContext = createContext<AnchorContextValue>({
  anchor: null,
  setAnchor: () => {
    // No Popover around: nothing to anchor.
  },
});

/** `open`, `defaultOpen`, `onOpenChange(open)` and `modal` work as with Radix. */
function Popover(props: ComponentProps<typeof UiPopover>) {
  const [anchor, setAnchor] = useState<Element | null>(null);
  const context = useMemo(() => ({ anchor, setAnchor }), [anchor]);
  return (
    <AnchorContext.Provider value={context}>
      <UiPopover {...props} />
    </AnchorContext.Provider>
  );
}

type PopoverTriggerProps = Omit<
  ComponentProps<typeof UiPopoverTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
  className?: string;
};

function PopoverTrigger({
  asChild,
  children,
  render: renderProp,
  ...props
}: PopoverTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiPopoverTrigger render={render} {...props}>
      {content}
    </UiPopoverTrigger>
  );
}

/**
 * Radix-era: positions the content against this element instead of the
 * trigger. UI SDK takes it as PopoverContent's `anchor`.
 */
function PopoverAnchor({
  className,
  ...props
}: ComponentProps<"div">) {
  const { setAnchor } = use(AnchorContext);
  return (
    <div
      className={className}
      data-slot="popover-anchor"
      ref={setAnchor}
      {...props}
    />
  );
}

export const popOverVariants = cva("", {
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

export interface BitPopoverProps
  extends Omit<
      ComponentProps<typeof UiPopoverContent>,
      "children" | "className"
    >,
    VariantProps<typeof popOverVariants> {
  children?: ReactNode;
  className?: string;
  /** Radix-era name of `keepMounted`. */
  forceMount?: boolean;
}

function PopoverContent({
  children,
  font,
  className,
  align = "center",
  anchor,
  forceMount,
  keepMounted,
  // Radix's 4px plus the old `mt-1`, which UI SDK's popover reset removes.
  sideOffset = 8,
  ...props
}: BitPopoverProps) {
  const { anchor: anchorElement } = use(AnchorContext);
  return (
    <UiPopoverContent
      align={align}
      anchor={anchor ?? anchorElement}
      className={cn(
        "bg-popover text-popover-foreground z-50 m-0 whitespace-normal text-start w-72 origin-(--transform-origin) rounded-md border p-4 shadow-md outline-hidden transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0",
        "relative bg-card border-y-6 border-foreground dark:border-ring rounded-none",
        font !== "normal" && "retro",
        className,
        // Radix sized `w-full` against its shrink-wrapped popper wrapper, so it
        // meant the content's width. In the top layer it would be the viewport's.
        "[&.w-full]:w-max"
      )}
      keepMounted={keepMounted ?? forceMount}
      sideOffset={sideOffset}
      {...props}
    >
      {children}

      <div
        aria-hidden="true"
        className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
      />
    </UiPopoverContent>
  );
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
