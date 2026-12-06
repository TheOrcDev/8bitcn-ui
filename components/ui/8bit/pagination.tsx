"use client";

/**
 * 8bitcn pagination. Usage (the install printed it too):
 *
 * import { Pagination, PaginationContent, PaginationLink, PaginationItem, PaginationPrevious, PaginationNext } from "@/components/ui/8bit/pagination";
 *
 * <Pagination page={page} pageCount={10} onPageChange={setPage}>
 *   <PaginationContent>
 *     <PaginationItem><PaginationPrevious /></PaginationItem>
 *     <PaginationItem><PaginationLink>1</PaginationLink></PaginationItem>
 *     <PaginationItem><PaginationLink>2</PaginationLink></PaginationItem>
 *     <PaginationItem><PaginationNext /></PaginationItem>
 *   </PaginationContent>
 * </Pagination>
 *
 * Also exports: PaginationEllipsis.
 * - With pageCount (or total and pageSize) it holds the page: page/defaultPage/onPageChange(page: number, details), from 1. A PaginationLink's page is its numeric child or a page prop.
 * - Without pageCount or total it is static markup: set isActive and href on each PaginationLink. In stateful mode use getHref on Pagination for link URLs; a per-link href is dropped.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/pagination)
 */

import {
  PaginationEllipsis as UiPaginationEllipsis,
  PaginationItem as UiPaginationItem,
  PaginationLink as UiPaginationLink,
  PaginationList as UiPaginationList,
  PaginationNext as UiPaginationNext,
  PaginationPrevious as UiPaginationPrevious,
  Pagination as UiPagination,
} from "@ui-sdk/react/pagination";
import { type VariantProps, cva } from "class-variance-authority";
import { MoreHorizontal } from "lucide-react";
import { createContext, useContext } from "react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export const paginationVariants = cva("", {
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

// The look the Radix version got from shadcn's pagination link (shadcn's
// button variants), kept inline so the item no longer needs the shadcn
// `pagination` registry dependency.
const linkVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        outline:
          "border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 rounded-md px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-md px-6 has-[>svg]:px-4",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "ghost",
      size: "icon",
    },
  }
);

const pixelLinkClasses = [
  "relative group",
  "bg-transparent hover:bg-transparent active:bg-transparent focus:bg-transparent",
  "rounded-none border-dashed border-y-4 border-transparent",
  "dark:hover:border-ring dark:focus:border-ring",
  "hover:border-foreground focus:border-foreground",
  "active:border-transparent",
  "data-[active=true]:border-none aria-[current=page]:border-none",
];

const stepClasses = [
  "relative group",
  "flex flex-row w-full text-sm",
  "bg-transparent hover:bg-transparent active:bg-transparent focus:bg-transparent",
  "rounded-none border-dashed border-y-4 border-transparent",
  "hover:border-foreground focus:border-foreground active:border-transparent",
  "dark:hover:border-ring dark:focus:border-ring",
  "data-[active=true]:border-none aria-[current=page]:border-none",
  "data-disabled:opacity-50",
];

type FontProps = VariantProps<typeof paginationVariants>;

/**
 * True inside a stateful (UI SDK) pagination: one with `pageCount` or
 * `total`. Without either, the parts render the Radix-era static markup.
 */
const StatefulContext = createContext(false);

type UiPaginationProps = React.ComponentProps<typeof UiPagination>;

type StatefulProps = Pick<
  UiPaginationProps,
  | "boundaries"
  | "controller"
  | "defaultPage"
  | "disabled"
  | "getHref"
  | "onPageChange"
  | "page"
  | "pageCount"
  | "pageSize"
  | "siblings"
  | "total"
>;

export type BitPaginationProps<T extends React.ElementType> =
  React.ComponentPropsWithoutRef<T> & FontProps;

export type BitPaginationRootProps = BitPaginationProps<"nav"> &
  Partial<StatefulProps>;

/**
 * Static markup as before by default. Pass `pageCount` (or `total` and
 * `pageSize`) and it becomes a UI SDK pagination: it holds the current page,
 * links are buttons (or `getHref` links), and agents can page it.
 */
function Pagination({
  boundaries,
  className,
  controller,
  defaultPage,
  disabled,
  font,
  getHref,
  onPageChange,
  page,
  pageCount,
  pageSize,
  siblings,
  total,
  variant,
  ...props
}: BitPaginationRootProps) {
  const classes = cn(
    "mx-auto flex w-full justify-center",
    paginationVariants({ variant }),
    font !== "normal" && "retro",
    className
  );

  if (pageCount === undefined && total === undefined) {
    return (
      <nav
        aria-label="pagination"
        className={classes}
        data-slot="pagination"
        {...props}
      />
    );
  }

  return (
    <StatefulContext.Provider value>
      <UiPagination
        {...(props as Omit<UiPaginationProps, "className">)}
        boundaries={boundaries}
        className={classes}
        controller={controller}
        defaultPage={defaultPage}
        disabled={disabled}
        getHref={getHref}
        onPageChange={onPageChange}
        page={page}
        pageCount={pageCount}
        pageSize={pageSize}
        siblings={siblings}
        total={total}
      />
    </StatefulContext.Provider>
  );
}

const ChevronLeftIcon = () => {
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
      <rect
        height="14"
        rx="1"
        transform="matrix(-1 0 0 1 128 136)"
        width="14"
      />
      <rect
        height="14"
        rx="1"
        transform="matrix(-1 0 0 1 144 152)"
        width="14"
      />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 160 72)" width="14" />
      <rect
        height="14"
        rx="1"
        transform="matrix(-1 0 0 1 160 168)"
        width="14"
      />
      <rect
        height="14"
        rx="1"
        transform="matrix(-1 0 0 1 112 120)"
        width="14"
      />
      <rect
        height="14"
        rx="1"
        transform="matrix(-1 0 0 1 128 104)"
        width="14"
      />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 144 88)" width="14" />
    </svg>
  );
};

const ChevronRightIcon = () => {
  return (
    <svg
      aria-hidden="true"
      className="raster-icon size-7"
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

/** The pixel frame drawn around the current page's link. */
const ActiveFrame = () => (
  <div className="absolute inset-0 z-10 w-full h-full pointer-events-none">
    <div
      aria-hidden="true"
      className="absolute top-0 left-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="absolute left-0 bottom-0 w-full h-1.5 bg-foreground dark:bg-ring pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="absolute top-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="absolute bottom-1 -left-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="absolute top-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
    />
    <div
      aria-hidden="true"
      className="absolute bottom-1 -right-1 w-1.5 h-1/2 bg-foreground dark:bg-ring pointer-events-none"
    />
  </div>
);

/** `PaginationContent` is UI SDK's `PaginationList`. */
function PaginationContent({
  className,
  font,
  variant: _variant,
  ...props
}: BitPaginationProps<"ul">) {
  const stateful = useContext(StatefulContext);
  const classes = cn(
    "flex flex-row items-center gap-1",
    "gap-2",
    font !== "normal" && "retro",
    className
  );
  if (stateful) {
    return (
      <UiPaginationList
        {...(props as React.ComponentProps<typeof UiPaginationList>)}
        className={classes}
      />
    );
  }
  return <ul className={classes} data-slot="pagination-content" {...props} />;
}

function PaginationItem({
  className,
  font,
  variant: _variant,
  ...props
}: BitPaginationProps<"li">) {
  const stateful = useContext(StatefulContext);
  const classes = cn(font !== "normal" && "retro", className);
  if (stateful) {
    return (
      <UiPaginationItem
        {...(props as React.ComponentProps<typeof UiPaginationItem>)}
        className={classes}
      />
    );
  }
  return <li className={classes} data-slot="pagination-item" {...props} />;
}

type PaginationLinkProps = {
  /** Static markup only: marks the current page. A stateful pagination knows it. */
  isActive?: boolean;
  /** Stateful only: the page this link goes to, from 1. Defaults to a numeric child. */
  page?: number;
  size?: "default" | "sm" | "lg" | "icon";
} & BitPaginationProps<"a">;

const pageFromChildren = (children: React.ReactNode) => {
  const text =
    typeof children === "number" || typeof children === "string"
      ? String(children).trim()
      : "";
  const page = Number(text);
  return text !== "" && Number.isInteger(page) ? page : undefined;
};

function PaginationLink({
  children,
  className,
  font,
  isActive,
  page,
  size = "icon",
  variant: _variant,
  ...props
}: PaginationLinkProps) {
  const stateful = useContext(StatefulContext);
  const pixel = cn(font !== "normal" && "retro", ...pixelLinkClasses);

  if (stateful) {
    const target = page ?? pageFromChildren(children);
    if (target === undefined) {
      throw new Error(
        "PaginationLink needs a `page` (or a page number as its child) inside a Pagination with `pageCount`."
      );
    }
    // Per-link `href` is replaced by `getHref` on the root.
    const { href: _href, ...rest } = props;
    return (
      <UiPaginationLink
        {...(rest as React.ComponentProps<typeof UiPaginationLink>)}
        className={(state) =>
          cn(
            linkVariants({
              variant: state.current ? "outline" : "ghost",
              size,
            }),
            pixel,
            className
          )
        }
        page={target}
      >
        {(state) => (
          <>
            {children ?? state.page}
            {state.current ? <ActiveFrame /> : null}
          </>
        )}
      </UiPaginationLink>
    );
  }

  return (
    <a
      aria-current={isActive ? "page" : undefined}
      className={cn(
        linkVariants({ variant: isActive ? "outline" : "ghost", size }),
        pixel,
        className
      )}
      data-active={isActive}
      data-slot="pagination-link"
      {...props}
    >
      {children}
      {isActive ? <ActiveFrame /> : null}
    </a>
  );
}

type PaginationStepProps = Omit<PaginationLinkProps, "page">;

function PaginationPrevious({
  className,
  font,
  size = "icon",
  variant: _variant,
  ...props
}: PaginationStepProps) {
  const stateful = useContext(StatefulContext);
  const classes = cn(
    linkVariants({ variant: "ghost", size }),
    ...stepClasses,
    font !== "normal" && "retro",
    className
  );
  const content = (
    <>
      <ChevronLeftIcon />
      <span className="hidden sm:block">Previous</span>
    </>
  );
  if (stateful) {
    const { href: _href, isActive: _isActive, ...rest } = props;
    return (
      <UiPaginationPrevious
        aria-label="Go to previous page"
        {...(rest as React.ComponentProps<typeof UiPaginationPrevious>)}
        className={classes}
      >
        {content}
      </UiPaginationPrevious>
    );
  }
  const { isActive: _isActive, ...rest } = props;
  return (
    <a
      aria-label="Go to previous page"
      className={classes}
      data-slot="pagination-link"
      {...rest}
    >
      {content}
    </a>
  );
}

function PaginationNext({
  className,
  font,
  size = "icon",
  variant: _variant,
  ...props
}: PaginationStepProps) {
  const stateful = useContext(StatefulContext);
  const classes = cn(
    linkVariants({ variant: "ghost", size }),
    ...stepClasses,
    font !== "normal" && "retro",
    className
  );
  const content = (
    <>
      <span className="hidden sm:block">Next</span>
      <ChevronRightIcon />
    </>
  );
  if (stateful) {
    const { href: _href, isActive: _isActive, ...rest } = props;
    return (
      <UiPaginationNext
        aria-label="Go to next page"
        {...(rest as React.ComponentProps<typeof UiPaginationNext>)}
        className={classes}
      >
        {content}
      </UiPaginationNext>
    );
  }
  const { isActive: _isActive, ...rest } = props;
  return (
    <a
      aria-label="Go to next page"
      className={classes}
      data-slot="pagination-link"
      {...rest}
    >
      {content}
    </a>
  );
}

function PaginationEllipsis({
  className,
  font,
  variant: _variant,
  ...props
}: BitPaginationProps<"span">) {
  const stateful = useContext(StatefulContext);
  const classes = cn(
    "flex size-9 items-center justify-center",
    font !== "normal" && "retro",
    className
  );
  const content = (
    <>
      <MoreHorizontal className="size-4" />
      <span className="sr-only">More pages</span>
    </>
  );
  if (stateful) {
    return (
      <UiPaginationEllipsis
        {...(props as React.ComponentProps<typeof UiPaginationEllipsis>)}
        className={classes}
      >
        {content}
      </UiPaginationEllipsis>
    );
  }
  return (
    <span
      aria-hidden
      className={classes}
      data-slot="pagination-ellipsis"
      {...props}
    >
      {content}
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};
