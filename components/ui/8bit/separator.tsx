import { Separator as UiSeparator } from "@ui-sdk/react/separator";
import type { ComponentProps, ReactNode } from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

export interface BitSeparatorProps
  extends Omit<ComponentProps<typeof UiSeparator>, "children" | "className"> {
  /** Radix-era prop: the only child becomes the separator element. */
  asChild?: boolean;
  children?: ReactNode;
  className?: string;
}

function Separator({
  asChild,
  render: renderProp,
  children,
  className,
  orientation = "horizontal",
  // Radix and shadcn default to a decorative line; UI SDK doesn't.
  decorative = true,
  ...props
}: BitSeparatorProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children,
    renderProp
  );

  return (
    <UiSeparator
      {...props}
      className={cn(
        "data-[orientation=horizontal]:bg-[length:16px_8px] data-[orientation=horizontal]:bg-[linear-gradient(90deg,var(--foreground)_75%,transparent_75%)] dark:data-[orientation=horizontal]:bg-[linear-gradient(90deg,var(--ring)_75%,transparent_75%)] shrink-0 data-[orientation=horizontal]:h-0.5 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-0.5 data-[orientation=vertical]:bg-[length:2px_16px] data-[orientation=vertical]:bg-[linear-gradient(0deg,var(--foreground)_75%,transparent_75%)] dark:data-[orientation=vertical]:bg-[linear-gradient(0deg,var(--ring)_75%,transparent_75%)]",
        className
      )}
      decorative={decorative}
      orientation={orientation}
      render={render}
    >
      {content}
    </UiSeparator>
  );
}

export { Separator };
