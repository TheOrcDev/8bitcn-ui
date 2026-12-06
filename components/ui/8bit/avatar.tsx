"use client";

/**
 * 8bitcn avatar. Usage (the install printed it too):
 *
 * import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/8bit/avatar";
 *
 * <Avatar>
 *   <AvatarImage src="/avatars/hero.png" alt="Hero" />
 *   <AvatarFallback>HE</AvatarFallback>
 * </Avatar>
 *
 * - variant: pixel (default, round pixel frame) | default | retro (both square frame). font="normal" drops the pixel font.
 * - Default size is size-10: pass className (size-16) to resize. AvatarFallback shows while there is no loaded image; delay (or delayMs) postpones it.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/avatar)
 */

import {
  AvatarFallback as UiAvatarFallback,
  AvatarImage as UiAvatarImage,
  Avatar as UiAvatar,
} from "@ui-sdk/react/avatar";
import { cva } from "class-variance-authority";
import type { ComponentProps, ReactNode, SyntheticEvent } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const avatarVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "",
      retro: "",
      pixel: "",
    },
  },
  defaultVariants: {
    font: "retro",
    variant: "pixel",
  },
});

type AvatarLoadingStatus = "idle" | "loading" | "loaded" | "error";

function PixelFrame() {
  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none z-10">
      {/* Top section - Row 1 */}
      <div className="absolute top-0 left-[23%] right-[23%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Top section - Row 2 */}
      <div className="absolute top-[6.25%] left-[17%] right-[17%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Top section - Row 3 */}
      <div className="absolute top-[12.5%] left-[11%] h-[7%] bg-foreground dark:bg-ring w-[20%]" />
      <div className="absolute top-[12.5%] right-[11%] h-[7%] bg-foreground dark:bg-ring w-[20%]" />

      {/* Top section - Row 4 */}
      <div className="absolute top-[18.75%] left-[5%] w-[20%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[18.75%] right-[5%] w-[20%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Top section - Row 5 */}
      <div className="absolute top-[25%] left-0 w-[20%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[25%] right-0 w-[20%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Top section - Rows 6-7 */}
      <div className="absolute top-[31.25%] left-0 w-[13.5%] h-[13%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[31.25%] right-0 w-[13.5%] h-[13%] bg-foreground dark:bg-ring" />

      {/* Top section - Rows 8-10 */}
      <div className="absolute top-[43.75%] left-0 w-[13.5%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[43.75%] right-0 w-[13.5%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Rows 8-10 (mirror) */}
      <div className="absolute top-[50%] left-0 w-[13.5%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[50%] right-0 w-[13.5%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Rows 6-7 (mirror) */}
      <div className="absolute top-[56.25%] left-0 w-[13.5%] h-[13%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[56.25%] right-0 w-[13.5%] h-[13%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Row 5 (mirror) */}
      <div className="absolute top-[68.75%] left-0 w-[20%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[68.75%] right-0 w-[20%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Row 4 (mirror) */}
      <div className="absolute top-[75%] left-[5%] w-[20%] h-[7%] bg-foreground dark:bg-ring" />
      <div className="absolute top-[75%] right-[5%] w-[20%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Row 3 (mirror) */}
      <div className="absolute top-[81.25%] left-[11%] h-[7%] bg-foreground dark:bg-ring w-[20%]" />
      <div className="absolute top-[81.25%] right-[11%] h-[7%] bg-foreground dark:bg-ring w-[20%]" />

      {/* Bottom section - Row 2 (mirror) */}
      <div className="absolute top-[87.5%] left-[17%] right-[17%] h-[7%] bg-foreground dark:bg-ring" />

      {/* Bottom section - Row 1 (mirror) */}
      <div className="absolute bottom-0 left-[23%] right-[23%] h-[7%] bg-foreground dark:bg-ring" />
    </div>
  );
}

function SquareFrame() {
  return (
    <>
      <div className="absolute top-0 left-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute top-1.5 -left-1.5 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-1.5 -left-1.5 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute top-1.5 -right-1.5 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
      <div className="absolute bottom-1.5 -right-1.5 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none" />
    </>
  );
}

export interface BitAvatarProps
  extends Omit<ComponentProps<typeof UiAvatar>, "children" | "className"> {
  /** Radix-era prop: the only child becomes the root element. */
  asChild?: boolean;
  children?: ReactNode;
  className?: string;
  font?: "normal" | "retro";
  variant?: "default" | "retro" | "pixel";
}

function Avatar({
  asChild,
  render: renderProp,
  children,
  className = "",
  font,
  variant = "pixel",
  ...props
}: BitAvatarProps) {
  const isPixel = variant === "pixel";
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );

  return (
    <div className={cn("relative size-max", className)}>
      {/* Pixel frame (only show if pixel variant) */}
      {isPixel && <PixelFrame />}

      <UiAvatar
        {...props}
        className={cn(
          "relative flex size-10 shrink-0 overflow-hidden text-xs",
          !isPixel && "rounded-none",
          isPixel && "rounded-full",
          font !== "normal" && "retro",
          variant === "retro" && "image-rendering-pixelated",
          className
        )}
        render={render}
      >
        {content}
      </UiAvatar>

      {/* Original border styling (only show if not pixel variant) */}
      {!isPixel && <SquareFrame />}
    </div>
  );
}

export interface BitAvatarImageProps
  extends Omit<ComponentProps<typeof UiAvatarImage>, "className"> {
  className?: string;
  font?: "normal" | "retro";
  /**
   * Radix-era prop, kept on the image. Reports `"loaded"` and `"error"` from
   * the image's own events; for every status use `onLoadingStatusChange` on
   * `Avatar`.
   */
  onLoadingStatusChange?: (status: AvatarLoadingStatus) => void;
  variant?: "default" | "retro" | "pixel";
}

function AvatarImage({
  className,
  font,
  onError,
  onLoad,
  onLoadingStatusChange,
  variant: _variant,
  ...props
}: BitAvatarImageProps) {
  return (
    <UiAvatarImage
      {...props}
      className={cn(
        "aspect-square h-full w-full",
        font === "retro" && "retro",
        className
      )}
      onError={(event: SyntheticEvent<HTMLImageElement>) => {
        onError?.(event);
        onLoadingStatusChange?.("error");
      }}
      onLoad={(event: SyntheticEvent<HTMLImageElement>) => {
        onLoad?.(event);
        onLoadingStatusChange?.("loaded");
      }}
    />
  );
}

export interface BitAvatarFallbackProps
  extends Omit<ComponentProps<typeof UiAvatarFallback>, "className"> {
  className?: string;
  /** Radix-era name for `delay`. */
  delayMs?: number;
}

function AvatarFallback({
  className,
  delay,
  delayMs,
  ...props
}: BitAvatarFallbackProps) {
  return (
    <UiAvatarFallback
      {...props}
      className={cn(
        "flex h-full w-full items-center justify-center rounded-full bg-muted text-foreground",
        className
      )}
      delay={delay ?? delayMs}
    />
  );
}

export { Avatar, AvatarImage, AvatarFallback };
