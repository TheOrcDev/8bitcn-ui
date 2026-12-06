"use client";

/**
 * 8bitcn drawer. Usage (the install printed it too):
 *
 * import { Drawer, DrawerHeader, DrawerFooter, DrawerClose, DrawerTrigger, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/8bit/drawer";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <Drawer open={open} onOpenChange={setOpen}>
 *   <DrawerTrigger asChild><Button>Open inventory</Button></DrawerTrigger>
 *   <DrawerContent>
 *     <DrawerHeader><DrawerTitle>Inventory</DrawerTitle><DrawerDescription>Your items.</DrawerDescription></DrawerHeader>
 *     <DrawerFooter><DrawerClose asChild><Button>Close</Button></DrawerClose></DrawerFooter>
 *   </DrawerContent>
 * </Drawer>
 *
 * Also exports: DrawerOverlay, DrawerPortal.
 * - open/defaultOpen/onOpenChange(open), modal, dismissible and snapPoints work as with vaul. Edge: side or direction on Drawer, or side="right" | "bottom" | "left" on DrawerContent (default bottom).
 * - Snap points: snapPoint/onSnapPointChange (vaul names activeSnapPoint/setActiveSnapPoint). DrawerContent has no close button: add a DrawerClose.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/drawer)
 */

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

type DrawerSide = "top" | "right" | "bottom" | "left";

const SIDES = new Set<string>(["top", "right", "bottom", "left"]);

const isSide = (value: unknown): value is DrawerSide =>
  typeof value === "string" && SIDES.has(value);

/**
 * The 8bit DrawerContent took `side`; UI SDK's drawer takes it on the root.
 * Read it from the root's direct children (and fragments). Children rendered
 * on the server arrive as lazy client references, so match the prop, not the
 * component type.
 */
function findContentSide(children: ReactNode): DrawerSide | undefined {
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

interface DrawerContextValue {
  /** DrawerContent reports its `side` here when the root couldn't read it. */
  reportSide: (side: DrawerSide) => void;
  /** The trigger, where focus returns on close (as with vaul). */
  triggerRef: RefObject<HTMLButtonElement | null>;
}

const DrawerContext = createContext<DrawerContextValue>({
  reportSide: () => {
    // No Drawer around: nothing to tell.
  },
  triggerRef: { current: null },
});

type UiDrawerProps = ComponentProps<typeof UiDrawer>;
/** A fraction up to 1, pixels, `"…px"`, `"…rem"`, `"…%"` or `"content"`. */
type SnapPoint = NonNullable<UiDrawerProps["snapPoints"]>[number];
type SnapPointChangeDetails = Parameters<
  NonNullable<UiDrawerProps["onSnapPointChange"]>
>[1];

export interface BitDrawerRootProps
  extends Omit<UiDrawerProps, "side" | "snapPoint" | "snapPoints"> {
  /** vaul-era name of `side`. */
  direction?: DrawerSide;
  /** The edge it comes from. Defaults to `direction`, DrawerContent's `side`, then `"bottom"`. */
  side?: DrawerSide;
  snapPoints?: SnapPoint[];
  snapPoint?: SnapPoint | null;
  /** vaul-era name of `snapPoint`. */
  activeSnapPoint?: SnapPoint | null;
  /** vaul-era name of `onSnapPointChange`. */
  setActiveSnapPoint?: (snapPoint: SnapPoint | null) => void;
  /** vaul-only, dropped: UI SDK doesn't scale the page. */
  shouldScaleBackground?: boolean;
}

/**
 * `open`, `defaultOpen`, `onOpenChange(open)`, `modal`, `dismissible` and
 * `snapPoints` work as with vaul. `direction`, `activeSnapPoint` and
 * `setActiveSnapPoint` map to UI SDK's `side`, `snapPoint` and
 * `onSnapPointChange`.
 */
function Drawer({
  activeSnapPoint,
  children,
  direction,
  onSnapPointChange,
  setActiveSnapPoint,
  shouldScaleBackground: _shouldScaleBackground,
  side,
  snapPoint,
  ...props
}: BitDrawerRootProps) {
  const [reportedSide, setReportedSide] = useState<DrawerSide>();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const context = useMemo(
    () => ({ reportSide: setReportedSide, triggerRef }),
    []
  );
  const controlledSnapPoint = snapPoint ?? activeSnapPoint;
  const snapProps =
    controlledSnapPoint === undefined ? {} : { snapPoint: controlledSnapPoint };
  const onSnap =
    onSnapPointChange || setActiveSnapPoint
      ? (next: SnapPoint, details: SnapPointChangeDetails) => {
          onSnapPointChange?.(next, details);
          setActiveSnapPoint?.(next);
        }
      : undefined;

  return (
    <DrawerContext.Provider value={context}>
      <UiDrawer
        onSnapPointChange={onSnap}
        side={
          side ??
          direction ??
          findContentSide(children) ??
          reportedSide ??
          "bottom"
        }
        {...snapProps}
        {...props}
      >
        {children}
      </UiDrawer>
    </DrawerContext.Provider>
  );
}

/** vaul-era: UI SDK renders the drawer in the top layer, in place. Kept as a passthrough. */
function DrawerPortal({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

const overlayClassName = "fixed inset-0 z-50 bg-black/50";

/** Dims the page. DrawerContent already renders one, as before. */
function DrawerOverlay({
  className,
  ...props
}: Omit<ComponentProps<typeof UiDrawerBackdrop>, "className"> & {
  className?: string;
}) {
  return (
    <UiDrawerBackdrop className={cn(overlayClassName, className)} {...props} />
  );
}

type DrawerCloseProps = Omit<
  ComponentProps<typeof UiDrawerClose>,
  "className"
> & {
  /** Radix-era: render the only child as the close button. */
  asChild?: boolean;
  className?: string;
};

function DrawerClose({
  asChild,
  children,
  render: renderProp,
  ...props
}: DrawerCloseProps) {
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

function DrawerTitle({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof UiDrawerTitle>, "className"> & {
  className?: string;
}) {
  return (
    <UiDrawerTitle
      className={cn("text-foreground font-semibold", className, "retro")}
      {...props}
    >
      {children}
    </UiDrawerTitle>
  );
}

function DrawerDescription({
  className,
  children,
  ...props
}: Omit<ComponentProps<typeof UiDrawerDescription>, "className"> & {
  className?: string;
}) {
  return (
    <UiDrawerDescription
      className={cn("text-muted-foreground text-sm", className, "retro")}
      {...props}
    >
      {children}
    </UiDrawerDescription>
  );
}

type DrawerTriggerProps = Omit<
  ComponentProps<typeof UiDrawerTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
  className?: string;
};

function DrawerTrigger({
  className,
  children,
  asChild,
  render: renderProp,
  ...props
}: DrawerTriggerProps) {
  const { triggerRef } = use(DrawerContext);
  const { render, children: content } = asChildProps(
    asChild,
    children as ReactNode,
    renderProp
  );
  return (
    <UiDrawerTrigger
      className={cn(
        // Only apply default trigger styling when NOT using asChild
        !asChild &&
          "border-foreground dark:border-ring hover:bg-transparent active:bg-transparent focus:bg-transparent rounded-none border-4 focus:border-foreground hover:border-foreground dark:focus:border-ring bg-transparent data-open:bg-transparent data-open:border-foreground dark:data-open:border-ring",
        className,
        "retro"
      )}
      ref={triggerRef}
      render={render}
      {...props}
    >
      {content}
    </UiDrawerTrigger>
  );
}

export const drawerVariants = cva("", {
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

export type DrawerProps = Omit<
  ComponentProps<typeof UiDrawerContent>,
  "children" | "className"
> &
  VariantProps<typeof drawerVariants> & {
    children?: ReactNode;
    className?: string;
    /** The edge it comes from. Read by Drawer (UI SDK takes it on the root). */
    side?: "right" | "bottom" | "left";
  };

function DrawerContent({
  className,
  children,
  font: _font,
  side = "bottom",
  finalFocus,
  ...props
}: DrawerProps) {
  const { reportSide, triggerRef } = use(DrawerContext);
  useLayoutEffect(() => {
    reportSide(side);
  }, [reportSide, side]);

  return (
    <>
      <UiDrawerBackdrop className={overlayClassName} />
      <UiDrawerContent
        className={cn(
          "border-foreground dark:border-ring rounded-none",
          // UI SDK keeps the drawer in place in the DOM, so it would inherit
          // its trigger's text styles (a table cell's nowrap). vaul portalled
          // it to <body>; whitespace-normal and text-start match that.
          "group/drawer-content bg-background relative z-50 m-0 whitespace-normal text-start flex h-auto flex-col p-0",
          "data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l-4 data-[side=right]:sm:max-w-sm",
          "data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r-4 data-[side=left]:sm:max-w-sm",
          "data-[side=top]:max-h-[80vh] data-[side=top]:w-full data-[side=top]:border-b-4",
          "data-[side=bottom]:mt-24 data-[side=bottom]:max-h-[80vh] data-[side=bottom]:w-full data-[side=bottom]:border-t-4",
          className,
          "retro"
        )}
        // vaul returned focus to the trigger on close, even when an agent or a
        // controller opened the drawer. UI SDK returns it to what was focused
        // before, so point it at the trigger.
        finalFocus={finalFocus ?? (() => triggerRef.current)}
        {...props}
      >
        <div
          aria-hidden="true"
          className="bg-muted mx-auto mt-4 hidden h-2 w-[100px] shrink-0 rounded-none group-data-[side=bottom]/drawer-content:block"
        />
        {children}
      </UiDrawerContent>
    </>
  );
}

function DrawerHeader({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 p-4", className, "retro")}
      data-slot="drawer-header"
      {...props}
    >
      {children}
    </div>
  );
}

function DrawerFooter({
  className,
  children,
  ...props
}: ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-auto flex flex-col gap-2 p-4", className, "retro")}
      data-slot="drawer-footer"
      {...props}
    >
      {children}
    </div>
  );
}

export {
  Drawer,
  DrawerHeader,
  DrawerFooter,
  DrawerClose,
  DrawerTrigger,
  DrawerContent,
  DrawerOverlay,
  DrawerPortal,
  DrawerTitle,
  DrawerDescription,
};
