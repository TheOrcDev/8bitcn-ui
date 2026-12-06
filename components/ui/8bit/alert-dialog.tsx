"use client";

/**
 * 8bitcn alert-dialog. Usage (the install printed it too):
 *
 * import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogFooter, AlertDialogTitle, AlertDialogDescription, AlertDialogAction, AlertDialogCancel } from "@/components/ui/8bit/alert-dialog";
 * import { Button } from "@/components/ui/8bit/button";
 *
 * <AlertDialog open={open} onOpenChange={setOpen}>
 *   <AlertDialogTrigger><Button variant="destructive">Delete save</Button></AlertDialogTrigger>
 *   <AlertDialogContent>
 *     <AlertDialogHeader><AlertDialogTitle>Delete this save?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
 *     <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={deleteSave}>Delete</AlertDialogAction></AlertDialogFooter>
 *   </AlertDialogContent>
 * </AlertDialog>
 *
 * Also exports: AlertDialogPortal, AlertDialogOverlay.
 * - open/defaultOpen/onOpenChange(open). AlertDialogTrigger renders its child as the trigger (asChild is on by default). AlertDialogContent renders its own backdrop.
 * - AlertDialogAction and AlertDialogCancel both close the dialog; Action's onClick runs first. Put Cancel first so it gets the initial focus.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/alert-dialog)
 */

import {
  AlertDialogBackdrop as UiAlertDialogBackdrop,
  AlertDialogClose as UiAlertDialogClose,
  AlertDialogContent as UiAlertDialogContent,
  AlertDialogDescription as UiAlertDialogDescription,
  AlertDialog as UiAlertDialog,
  AlertDialogTitle as UiAlertDialogTitle,
  AlertDialogTrigger as UiAlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const alertDialogVariants = cva("", {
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

type FontProps = VariantProps<typeof alertDialogVariants>;

export interface BitAlertDialogProps
  extends React.ComponentProps<typeof UiAlertDialog>,
    FontProps {}

/** `open`, `defaultOpen` and `onOpenChange(open)` work as with Radix. */
function AlertDialog({ font: _font, ...props }: BitAlertDialogProps) {
  return <UiAlertDialog {...props} />;
}

type AlertDialogTriggerProps = Omit<
  React.ComponentProps<typeof UiAlertDialogTrigger>,
  "className"
> & {
  /** Radix-era: render the only child as the trigger. On by default, as before. */
  asChild?: boolean;
  className?: string;
};

function AlertDialogTrigger({
  asChild = true,
  render: renderProp,
  children,
  className,
  ...props
}: AlertDialogTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiAlertDialogTrigger className={className} render={render} {...props}>
      {content}
    </UiAlertDialogTrigger>
  );
}

/** Radix-era: UI SDK renders the dialog in the top layer, in place. Kept as a passthrough. */
function AlertDialogPortal({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

// The Radix version stacked two bg-black/50 overlays (its own and shadcn's
// inside AlertDialogContent), so the page dimmed to 75%. One layer at 75%
// keeps that look.
const overlayClassName =
  "fixed inset-0 z-50 bg-black/75 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0";

/** Dims the page. AlertDialogContent already renders one, as Radix's did. */
function AlertDialogOverlay({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogBackdrop>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogBackdrop
      className={cn(overlayClassName, className)}
      {...props}
    />
  );
}

interface BitAlertDialogContentProps
  extends Omit<
      React.ComponentProps<typeof UiAlertDialogContent>,
      "children" | "className"
    >,
    FontProps {
  children?: React.ReactNode;
  className?: string;
}

function AlertDialogContent({
  className,
  children,
  font,
  ...props
}: BitAlertDialogContentProps) {
  return (
    <>
      <UiAlertDialogBackdrop className={overlayClassName} />
      <UiAlertDialogContent
        className={cn(
          "bg-background text-foreground fixed top-[50%] left-[50%] z-50 m-0 whitespace-normal text-start grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-4 rounded-lg border p-6 shadow-lg transition-[opacity,scale] duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:max-w-lg",
          "rounded-none border-y-6 border-foreground dark:border-ring",
          font !== "normal" && "retro",
          className
        )}
        {...props}
      >
        {children}

        <div
          aria-hidden="true"
          className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        />
      </UiAlertDialogContent>
    </>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-2 text-center sm:text-left", className)}
      data-slot="alert-dialog-header"
      {...props}
    />
  );
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        "flex flex-col-reverse sm:flex-row gap-4",
        className
      )}
      data-slot="alert-dialog-footer"
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogTitle>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogTitle
      className={cn("text-lg font-semibold", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiAlertDialogDescription>, "className"> & {
  className?: string;
}) {
  return (
    <UiAlertDialogDescription
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

// shadcn's buttonVariants() / buttonVariants({ variant: "outline" }), inlined.
const buttonBaseClassName =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 h-9 px-4 py-2 has-[>svg]:px-3";
const buttonDefaultClassName =
  "bg-primary text-primary-foreground hover:bg-primary/90";
const buttonOutlineClassName =
  "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50";

type AlertDialogCloseProps = Omit<
  React.ComponentProps<typeof UiAlertDialogClose>,
  "className"
> & {
  /** Radix-era: render the only child as the button. */
  asChild?: boolean;
  className?: string;
};

function PixelBorder() {
  return (
    <>
      <div className="absolute -top-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -top-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -bottom-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -bottom-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-1.5 -left-1.5 h-2/3 w-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-1.5 -right-1.5 h-2/3 w-1.5 bg-foreground dark:bg-ring" />
    </>
  );
}

/**
 * The agreeing answer. Closes the dialog with `returnValue` `"confirm"`
 * (UI SDK). `onClick` runs before it closes, as with Radix.
 */
function AlertDialogAction({
  asChild,
  render: renderProp,
  children,
  className,
  value = "confirm",
  ...props
}: AlertDialogCloseProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiAlertDialogClose
      className={cn(
        buttonBaseClassName,
        buttonDefaultClassName,
        "rounded-none active:translate-y-1 transition-transform relative bg-primary",
        "ring-0 border-none",
        className
      )}
      render={render}
      value={value}
      {...props}
    >
      {content}
      <PixelBorder />
      {/* Top shadow */}
      <div className="absolute top-0 left-0 w-full h-1.5 bg-foreground/20" />
      <div className="absolute top-1.5 left-0 w-3 h-1.5 bg-foreground/20" />
      {/* Bottom shadow */}
      <div className="absolute bottom-0 left-0 w-full h-1.5 bg-foreground/20" />
      <div className="absolute bottom-1.5 right-0 w-3 h-1.5 bg-foreground/20" />
    </UiAlertDialogClose>
  );
}

/** The safe answer. UI SDK focuses it first when it comes first, as Radix did. */
function AlertDialogCancel({
  asChild,
  render: renderProp,
  children,
  className,
  ...props
}: AlertDialogCloseProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiAlertDialogClose
      className={cn(
        buttonBaseClassName,
        buttonOutlineClassName,
        "rounded-none active:translate-y-1 transition-transform relative bg-background",
        "ring-0 border-none",
        className
      )}
      render={render}
      {...props}
    >
      {content}
      <PixelBorder />
    </UiAlertDialogClose>
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
