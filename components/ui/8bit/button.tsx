import { Button as UiButton } from "@ui-sdk/react/button";

/**
 * 8bitcn button. Usage (the install printed it too):
 *
 * import { Button } from "@/components/ui/8bit/button";
 * import Link from "next/link";
 *
 * <Button onClick={save}>Save</Button>
 * <Button variant="outline" size="sm" type="button">Cancel</Button>
 * <Button asChild><Link href="/play">Play</Link></Button>
 *
 * - variant: default | destructive | outline | secondary | ghost | link. size: default | sm | lg | icon. font="normal" drops the pixel font.
 * - Defaults to type="submit" like a native button: use type="button" for other buttons inside a form.
 * - asChild (or render={<Link />}) renders your element with the button's look.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/button)
 */

import { type VariantProps, cva } from "class-variance-authority";
import type {
  ButtonHTMLAttributes,
  ComponentProps,
  MouseEvent,
  Ref,
} from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

// The base look the Radix version got from shadcn's button, kept inline so the
// item no longer needs the shadcn `button` registry dependency.
const baseButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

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
  /** UI SDK's `render`: the element to render instead, like `<Link href="…" />`. */
  render?: ComponentProps<typeof UiButton>["render"];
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
  render: renderProp,
  children,
  className,
  font,
  onClick,
  size,
  type = "submit",
  variant,
  ...props
}: BitButtonProps) {
  const pixelBorder = getPixelBorderStyle(size, variant);
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );

  return (
    <UiButton
      {...props}
      className={cn(
        baseButtonVariants({ variant, size }),
        "rounded-none active:translate-y-1 transition-transform relative inline-flex items-center justify-center gap-1.5 border-none",
        size === "icon" && "mx-1 my-0",
        font !== "normal" && "retro",
        pixelBorder && pixelBorderBase,
        pixelBorder && pixelBorderStyles[pixelBorder],
        className
      )}
      data-pixel-border={pixelBorder}
      data-size={size ?? "default"}
      data-variant={variant ?? "default"}
      onClick={onClick as ((event: MouseEvent<HTMLElement>) => void) | undefined}
      render={render}
      // A native <button> submits its form by default; Radix-era call sites
      // rely on that, so keep it (UI SDK's own default is "button").
      type={type}
    >
      {content}
    </UiButton>
  );
}

export { Button };
