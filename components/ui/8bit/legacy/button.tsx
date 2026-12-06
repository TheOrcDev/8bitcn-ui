import { type VariantProps, cva } from "class-variance-authority";
import type { ButtonHTMLAttributes, Ref } from "react";

import { Button as ShadcnButton } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const buttonVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "bg-foreground",
      destructive: "bg-foreground",
      outline: "bg-foreground",
      secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
      ghost: "hover:bg-accent hover:text-accent-foreground",
      link: "text-primary underline-offset-4 hover:underline",
    },
    size: {
      default: "",
      sm: "",
      lg: "",
      icon: "",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export interface BitButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

// The pixel border is drawn with CSS on the button itself, not with extra
// elements: ::before draws the top edge (bar, corners and top shading),
// ::after the bottom edge, and two box-shadows in Tailwind's ring-offset slot
// draw the side bars, so focus rings and shadow-* utilities still compose.
// `data-pixel-border` names the style, for selectors that need to hide it.
const pixelBorderBase =
  "[--pixel-border:var(--foreground)] dark:[--pixel-border:var(--ring)] before:pointer-events-none before:absolute before:border-(--pixel-border) after:pointer-events-none after:absolute after:border-(--pixel-border)";

const pixelBorderStyles = {
  // Edge bars, corners and the inner top-left and bottom-right shading.
  shaded:
    "[--pixel-shade:color-mix(in_oklab,var(--foreground)_20%,transparent)] ring-0 [--tw-ring-offset-shadow:-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)] before:inset-x-[6px] before:-top-[6px] before:h-[18px] before:border-t-[6px] before:shadow-[-12px_0_0_-6px_var(--pixel-shade),-12px_6px_0_-6px_var(--pixel-shade),12px_0_0_-6px_var(--pixel-shade),-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border),inset_6px_6px_0_0_var(--pixel-shade)] after:inset-x-[6px] after:-bottom-[6px] after:h-[18px] after:border-b-[6px] after:shadow-[12px_0_0_-6px_var(--pixel-shade),12px_-6px_0_-6px_var(--pixel-shade),-12px_0_0_-6px_var(--pixel-shade),-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border),inset_-6px_-6px_0_0_var(--pixel-shade)]",
  // Edge bars and corners only.
  outline:
    "ring-0 [--tw-ring-offset-shadow:-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)] before:inset-x-[6px] before:-top-[6px] before:h-[18px] before:border-t-[6px] before:shadow-[-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)] after:inset-x-[6px] after:-bottom-[6px] after:h-[18px] after:border-b-[6px] after:shadow-[-12px_0_0_-6px_var(--pixel-border),12px_0_0_-6px_var(--pixel-border)]",
  // Square icon button: a 5px frame (6px from md) with notched sides.
  icon: "before:inset-0 before:border-y-[5px] md:before:border-y-[6px] after:inset-x-[-4px] after:inset-y-[4px] after:border-x-[5px] md:after:border-x-[6px]",
} as const;

type PixelBorderStyle = keyof typeof pixelBorderStyles;

function getPixelBorderStyle(
  size: BitButtonProps["size"],
  variant: BitButtonProps["variant"]
): PixelBorderStyle | undefined {
  if (size === "icon") {
    return "icon";
  }
  if (variant === "ghost" || variant === "link") {
    return undefined;
  }
  return variant === "outline" ? "outline" : "shaded";
}

function Button({
  asChild = false,
  children,
  className,
  font,
  size,
  variant,
  ...props
}: BitButtonProps) {
  const pixelBorder = getPixelBorderStyle(size, variant);

  return (
    <ShadcnButton
      {...props}
      className={cn(
        "rounded-none active:translate-y-1 transition-transform relative inline-flex items-center justify-center gap-1.5 border-none",
        size === "icon" && "mx-1 my-0",
        font !== "normal" && "retro",
        pixelBorder && pixelBorderBase,
        pixelBorder && pixelBorderStyles[pixelBorder],
        className
      )}
      data-pixel-border={pixelBorder}
      size={size}
      variant={variant}
      asChild={asChild}
    >
      {children}
    </ShadcnButton>
  );
}

export { Button };
