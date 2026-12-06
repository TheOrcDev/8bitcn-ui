"use client";

import {
  DrawerBackdrop as UiDrawerBackdrop,
  DrawerClose as UiDrawerClose,
  DrawerContent as UiDrawerContent,
  DrawerDescription as UiDrawerDescription,
  Drawer as UiDrawer,
  DrawerTitle as UiDrawerTitle,
  DrawerTrigger as UiDrawerTrigger,
} from "@ui-sdk/react/drawer";
import { type VariantProps, cva } from "class-variance-authority";
import {
  Children,
  type ComponentProps,
  createContext,
  Fragment,
  isValidElement,
  type ReactNode,
  type RefObject,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const sheetVariants = cva("", {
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

type SheetSide = "top" | "right" | "bottom" | "left";

const SIDES = new Set<string>(["top", "right", "bottom", "left"]);

const isSide = (value: unknown): value is SheetSide =>
  typeof value === "string" && SIDES.has(value);

/**
 * Radix put `side` on SheetContent; UI SDK's drawer takes it on the root.
 * Read it from the root's direct children (and fragments). Children rendered
 * on the server arrive as lazy client references, so match the prop, not the
 * component type.
 */
function findContentSide(children: ReactNode): SheetSide | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode; side?: unknown }>(child)) {
      continue;
    }
    if (isSide(child.props.side)) {
      return child.props.side;
    }
    if (child.type === Fragment) {
      const nested = findContentSide(child.props.children);
      if (nested) {
        return nested;
      }
    }
  }
}

interface SheetContextValue {
  /** SheetContent reports its `side` here when the root couldn't read it. */
  reportSide: (side: SheetSide) => void;
  /** The trigger, where focus returns on close (as with Radix). */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

const SheetContext = createContext<SheetContextValue>({
  reportSide: () => {
    // No Sheet around: nothing to tell.
  },
  triggerRef: { current: null },
});

type UiDrawerProps = ComponentProps<typeof UiDrawer>;

export interface BitSheetRootProps extends Omit<UiDrawerProps, "side"> {
  /** The edge the sheet comes from. Defaults to SheetContent's `side`, then `"right"`. */
  side?: SheetSide;
}

/** `open`, `defaultOpen`, `onOpenChange(open)` and `modal` work as with Radix. */
function Sheet({ children, side, ...props }: BitSheetRootProps) {
  const [reportedSide, setReportedSide] = useState<SheetSide>();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const context = useMemo(
    () => ({ reportSide: setReportedSide, triggerRef }),
    []
  );
  return (
    <SheetContext.Provider value={context}>
      <UiDrawer
        side={side ?? findContentSide(children) ?? reportedSide ?? "right"}
        {...props}
      >
        {children}
      </UiDrawer>
    </SheetContext.Provider>
  );
}

type SheetTriggerProps = Omit<
  ComponentProps<typeof UiDrawerTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
  className?: string;
};

function SheetTrigger({
  asChild,
  children,
  render: renderProp,
  ...props
}: SheetTriggerProps) {
  const { triggerRef } = use(SheetContext);
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiDrawerTrigger ref={triggerRef} render={render} {...props}>
      {content}
    </UiDrawerTrigger>
  );
}

type SheetCloseProps = Omit<
  ComponentProps<typeof UiDrawerClose>,
  "className"
> & {
  /** Radix-era: render the only child as the close button. */
  asChild?: boolean;
  className?: string;
};

function SheetClose({
  asChild,
  children,
  render: renderProp,
  ...props
}: SheetCloseProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiDrawerClose render={render} {...props}>
      {content}
    </UiDrawerClose>
  );
}

function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 p-4", className)}
      data-slot="sheet-header"
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      data-slot="sheet-footer"
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: Omit<ComponentProps<typeof UiDrawerTitle>, "className"> & {
  className?: string;
}) {
  return (
    <UiDrawerTitle
      className={cn("text-foreground font-semibold", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: Omit<ComponentProps<typeof UiDrawerDescription>, "className"> & {
  className?: string;
}) {
  return (
    <UiDrawerDescription
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

const overlayClassName = "fixed inset-0 z-50 bg-black/50";

export type BitSheetProps = Omit<
  ComponentProps<typeof UiDrawerContent>,
  "children" | "className"
> &
  VariantProps<typeof sheetVariants> & {
    children?: ReactNode;
    className?: string;
    /** The edge the sheet comes from. Read by Sheet (UI SDK takes it on the root). */
    side?: SheetSide;
  };

function SheetContent({
  className,
  children,
  side = "right",
  font,
  finalFocus,
  ...props
}: BitSheetProps) {
  const { reportSide, triggerRef } = use(SheetContext);
  useLayoutEffect(() => {
    reportSide(side);
  }, [reportSide, side]);

  return (
    <>
      <UiDrawerBackdrop className={overlayClassName} />
      <UiDrawerContent
        className={cn(
          "bg-background relative z-50 m-0 whitespace-normal text-start flex flex-col gap-4 p-0 shadow-lg",
          (side === "right" || side === "left") && "h-full w-3/4 sm:max-w-sm",
          (side === "top" || side === "bottom") && "h-auto w-full",
          sheetVariants({
            font,
            className,
          })
        )}
        // Radix returned focus to the trigger on close, even when an agent or
        // a controller opened the sheet. UI SDK returns it to what was
        // focused before, so point it at the trigger.
        finalFocus={finalFocus ?? (() => triggerRef.current)}
        {...props}
      >
        <div className="w-full h-full relative">
          {children}
          {/* 8 bit borders */}
          {side !== "top" && (
            <div
              aria-hidden="true"
              className="absolute top-0 left-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none"
            />
          )}
          {side !== "bottom" && (
            <div
              aria-hidden="true"
              className="absolute bottom-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none"
            />
          )}
          {side !== "left" && (
            <>
              <div
                aria-hidden="true"
                className="absolute top-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
              />
            </>
          )}
          {side !== "right" && (
            <>
              <div
                aria-hidden="true"
                className="absolute top-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute bottom-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
              />
            </>
          )}
        </div>
        <UiDrawerClose
          aria-label="Close"
          className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
        >
          <svg
            aria-hidden="true"
            className="w-6 h-6"
            color=""
            fill="currentColor"
            height={50}
            stroke="currentColor"
            strokeWidth={0.25}
            viewBox="0 0 256 256"
            width={50}
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 120 152)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 104 168)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 184 184)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 88 184)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 168 104)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 184 88)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 200 72)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 200 200)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 152 120)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 152 152)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 136 136)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 120 120)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 136 136)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 168 168)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 88 88)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 72 72)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 72 200)"
              width={14}
            />
            <rect
              height={14}
              rx={1}
              transform="matrix(0 -1 -1 0 104 104)"
              width={14}
            />
          </svg>
        </UiDrawerClose>
      </UiDrawerContent>
    </>
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
};
