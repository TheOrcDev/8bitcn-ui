"use client";

import {
  DialogBackdrop,
  Dialog as UiDialog,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  DialogTitle as UiDialogTitle,
  DialogTrigger as UiDialogTrigger,
} from "@ui-sdk/react/dialog";
import { type VariantProps, cva } from "class-variance-authority";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const dialogContentVariants = cva("", {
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

/** `open`, `defaultOpen`, `onOpenChange(open)` and `modal` work as with Radix. */
function Dialog(props: React.ComponentProps<typeof UiDialog>) {
  return <UiDialog {...props} />;
}

type UiTriggerProps = React.ComponentProps<typeof UiDialogTrigger>;

type DialogTriggerProps = UiTriggerProps & {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
};

function DialogTrigger({ asChild, children, ...props }: DialogTriggerProps) {
  if (!asChild) {
    return <UiDialogTrigger {...props}>{children}</UiDialogTrigger>;
  }
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode
  );
  return (
    <UiDialogTrigger render={render} {...props}>
      {content}
    </UiDialogTrigger>
  );
}

type UiCloseProps = React.ComponentProps<typeof UiDialogClose>;

type DialogCloseProps = UiCloseProps & {
  /** Radix-era: render the only child as the close button. */
  asChild?: boolean;
};

function DialogClose({ asChild, children, ...props }: DialogCloseProps) {
  if (!asChild) {
    return <UiDialogClose {...props}>{children}</UiDialogClose>;
  }
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode
  );
  return (
    <UiDialogClose render={render} {...props}>
      {content}
    </UiDialogClose>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col space-y-1.5 text-center sm:text-left",
        className
      )}
      data-slot="dialog-header"
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
        className
      )}
      data-slot="dialog-footer"
      {...props}
    />
  );
}

export interface BitDialogProps
  extends React.ComponentProps<"div">,
    VariantProps<typeof dialogContentVariants> {}

function DialogTitle({
  className,
  font,
  ...props
}: Omit<React.ComponentProps<typeof UiDialogTitle>, "className"> &
  VariantProps<typeof dialogContentVariants> & { className?: string }) {
  return (
    <UiDialogTitle
      className={cn(
        "text-lg font-semibold leading-none tracking-tight",
        font !== "normal" && "retro",
        className
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: Omit<React.ComponentProps<typeof UiDialogDescription>, "className"> & {
  className?: string;
}) {
  return (
    <UiDialogDescription
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

type UiContentProps = React.ComponentProps<typeof UiDialogContent>;

export interface BitDialogContentProps
  extends Omit<UiContentProps, "className" | "children">,
    VariantProps<typeof dialogContentVariants> {
  children?: React.ReactNode;
  className?: string;
}

function DialogContent({
  className,
  children,
  font,
  ...props
}: BitDialogContentProps) {
  return (
    <>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <UiDialogContent
        className={cn(
          "fixed top-[50%] left-[50%] z-50 m-0 whitespace-normal text-start grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 text-foreground shadow-lg transition-[opacity,scale] duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:rounded-lg",
          "bg-card rounded-none border-none",
          font !== "normal" && "retro",
          className
        )}
        {...props}
      >
        {children}

        <UiDialogClose
          aria-label="Close"
          className="absolute top-4 right-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
        >
      <svg
        width={50}
        height={50}
        viewBox="0 0 256 256"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        stroke="currentColor"
        strokeWidth={0.25}
        color=""
        className="w-9 h-9"
        aria-hidden="true"
      >
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 120 152)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 104 168)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 184 184)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 88 184)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 168 104)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 184 88)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 200 72)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 200 200)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 152 120)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 152 152)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 136 136)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 120 120)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 136 136)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 168 168)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 88 88)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 72 72)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 72 200)"
        />
        <rect
          width={14}
          height={14}
          rx={1}
          transform="matrix(0 -1 -1 0 104 104)"
        />
      </svg>
        </UiDialogClose>

        <div
          aria-hidden="true"
          className="absolute inset-0 border-x-6 -mx-1.5 border-foreground dark:border-ring pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 border-y-6 -my-1.5 border-foreground dark:border-ring pointer-events-none"
        />
      </UiDialogContent>
    </>
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogHeader,
  DialogFooter,
  DialogDescription,
  DialogTitle,
  DialogContent,
  DialogClose,
};
