"use client";

/**
 * 8bitcn breadcrumb. Usage (the install printed it too):
 *
 * import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/8bit/breadcrumb";
 *
 * <Breadcrumb>
 *   <BreadcrumbList>
 *     <BreadcrumbItem><BreadcrumbLink href="/">Home</BreadcrumbLink></BreadcrumbItem>
 *     <BreadcrumbSeparator />
 *     <BreadcrumbItem><BreadcrumbPage>Quests</BreadcrumbPage></BreadcrumbItem>
 *   </BreadcrumbList>
 * </Breadcrumb>
 *
 * Also exports: BreadcrumbEllipsis.
 * - BreadcrumbLink renders an <a href>; asChild renders your router link instead. BreadcrumbPage is the current page (aria-current="page", not a link).
 * - BreadcrumbEllipsis marks collapsed crumbs. The nav is named "breadcrumb".
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/breadcrumb)
 */

import { Button as UiButton } from "@ui-sdk/react/button";
import { type VariantProps, cva } from "class-variance-authority";
import { MoreHorizontal } from "lucide-react";
import { cloneElement } from "react";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const breadcrumbVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
    variant: {
      default: "text-card-foreground",
      destructive:
        "text-destructive [&>svg]:text-current *:data-[slot=alert-description]:text-destructive/90",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

type BreadcrumbVariantProps = VariantProps<typeof breadcrumbVariants>;

interface BitBreadcrumbNavigationProps
  extends React.ComponentProps<"nav">,
    BreadcrumbVariantProps {}

interface BitBreadcrumbOrderedListProps
  extends React.ComponentProps<"ol">,
    BreadcrumbVariantProps {}

interface BitBreadcrumbSpanProps
  extends React.ComponentProps<"span">,
    BreadcrumbVariantProps {}

interface BitBreadcrumbListItemProps
  extends React.ComponentProps<"li">,
    BreadcrumbVariantProps {}

interface BitBreadcrumbLinkProps
  extends React.ComponentProps<"a">,
    BreadcrumbVariantProps {
  /** Render the only child as the link, like Next.js's `<Link>`. */
  asChild?: boolean;
}

const ChevronRight = () => {
  return (
    <svg
      aria-hidden="true"
      className="size-7"
      color=""
      fill="currentColor"
      height="50"
      stroke="currentColor"
      strokeWidth="0.25"
      viewBox="0 0 256 256"
      width="50"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect height="14" rx="1" width="14" x="128" y="136" />
      <rect height="14" rx="1" width="14" x="112" y="152" />
      <rect height="14" rx="1" width="14" x="96" y="72" />
      <rect height="14" rx="1" width="14" x="96" y="168" />
      <rect height="14" rx="1" width="14" x="144" y="120" />
      <rect height="14" rx="1" width="14" x="128" y="104" />
      <rect height="14" rx="1" width="14" x="112" y="88" />
    </svg>
  );
};

function Breadcrumb({
  children,
  className,
  font,
  variant,
  ...props
}: BitBreadcrumbNavigationProps) {
  return (
    <div
      className={cn(
        "mb-4 flex items-center space-x-1 text-sm leading-none text-muted-foreground",
        className
      )}
    >
      <nav
        aria-label="breadcrumb"
        data-slot="breadcrumb"
        {...props}
        className={cn(
          "relative rounded-none border-none bg-background",
          breadcrumbVariants({ variant }),
          font !== "normal" && "retro",
          className
        )}
      >
        {children}
      </nav>
    </div>
  );
}

function BreadcrumbList({
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbOrderedListProps) {
  return (
    <ol
      className={cn(
        "text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5",
        className,
        font !== "normal" && "retro"
      )}
      data-slot="breadcrumb-list"
      {...props}
    />
  );
}

function BreadcrumbItem({
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbListItemProps) {
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1.5",
        className,
        font !== "normal" && "retro"
      )}
      data-slot="breadcrumb-item"
      {...props}
    />
  );
}

type UiButtonProps = React.ComponentProps<typeof UiButton>;

/**
 * A crumb. It renders a UI SDK `Button` with an `<a>` (or, with `asChild`,
 * your router's link), so agents see it and can press it.
 */
function BreadcrumbLink({
  asChild,
  children,
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbLinkProps) {
  const classes = cn(className, font !== "normal" && "retro");
  // The render element's props win over the Button's, so it keeps
  // shadcn's data-slot instead of "button".
  if (asChild) {
    const { render, children: content } = asChildProps(asChild, children);
    return (
      <UiButton
        {...(props as Omit<UiButtonProps, "render">)}
        className={classes}
        render={
          render
            ? cloneElement(render, { "data-slot": "breadcrumb-link" } as object)
            : undefined
        }
      >
        {content}
      </UiButton>
    );
  }
  const { href, ...rest } = props;
  return (
    <UiButton
      {...(rest as Omit<UiButtonProps, "render">)}
      className={classes}
      render={<a data-slot="breadcrumb-link" href={href} />}
    >
      {children}
    </UiButton>
  );
}

function BreadcrumbPage({
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbSpanProps) {
  return (
    // biome-ignore lint/a11y/useFocusableInteractive: shadcn's current-page crumb, a disabled link
    <span
      aria-current="page"
      aria-disabled="true"
      className={cn(
        "text-foreground font-normal",
        className,
        font !== "normal" && "retro"
      )}
      data-slot="breadcrumb-page"
      role="link"
      {...props}
    />
  );
}

function BreadcrumbSeparator({
  children,
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbListItemProps) {
  return (
    <li
      aria-hidden="true"
      className={cn(
        "[&>svg]:size-3.5",
        className,
        font !== "normal" && "retro",
        "[&>svg]:size-7"
      )}
      data-slot="breadcrumb-separator"
      role="presentation"
      {...props}
    >
      {children ?? <ChevronRight />}
    </li>
  );
}

function BreadcrumbEllipsis({
  className,
  font,
  variant: _variant,
  ...props
}: BitBreadcrumbSpanProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-9 items-center justify-center",
        className,
        font !== "normal" && "retro"
      )}
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">More</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
};
