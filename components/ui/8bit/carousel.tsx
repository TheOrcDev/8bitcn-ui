"use client";

/**
 * 8bitcn carousel. Usage (the install printed it too):
 *
 * import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/8bit/carousel";
 *
 * <Carousel aria-label="Screenshots" opts={{ loop: true }} onPageChange={(page) => setPage(page)}>
 *   <CarouselContent>
 *     <CarouselItem>Level 1</CarouselItem>
 *     <CarouselItem>Level 2</CarouselItem>
 *   </CarouselContent>
 *   <CarouselPrevious />
 *   <CarouselNext />
 * </Carousel>
 *
 * Also exports: CarouselPlayToggle.
 * - UI SDK pages count from 1: page/defaultPage/onPageChange(page: number, details). opts (loop, align, axis, startIndex, ...) and setApi (snaps from 0) still work; embla plugins don't.
 * - Autoplay: defaultPlaying and interval on Carousel, plus CarouselPlayToggle. Previous/Next sit outside the carousel's edges (labels "Previous slide"/"Next slide"): leave margin.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/carousel)
 */

import {
  CarouselContent as UiCarouselContent,
  CarouselItem as UiCarouselItem,
  CarouselNext as UiCarouselNext,
  CarouselPlayToggle as UiCarouselPlayToggle,
  CarouselPrevious as UiCarouselPrevious,
  CarouselViewport as UiCarouselViewport,
  Carousel as UiCarousel,
  createCarouselController,
} from "@ui-sdk/react/carousel";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type * as React from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type UiCarouselProps = React.ComponentProps<typeof UiCarousel>;
type CarouselController = ReturnType<typeof createCarouselController>;

/** The embla options 8bitcn's carousel took, mapped onto UI SDK. */
interface CarouselOptions {
  align?: "start" | "center" | "end";
  axis?: "x" | "y";
  dragFree?: boolean;
  loop?: boolean;
  skipSnaps?: boolean;
  slidesToScroll?: number | "auto";
  startIndex?: number;
  watchDrag?: boolean;
}

type CarouselEvent = "select" | "reInit" | "settle";
type CarouselListener = (api: CarouselApi) => void;

/**
 * The part of embla's API that `setApi` callers used, on top of UI SDK's
 * controller. Snaps count from 0, as in embla; UI SDK pages count from 1.
 */
export interface CarouselApi {
  canScrollNext: () => boolean;
  canScrollPrev: () => boolean;
  /** UI SDK's controller, for everything else (play, pause, progress). */
  controller: CarouselController;
  off: (event: CarouselEvent, listener: CarouselListener) => CarouselApi;
  on: (event: CarouselEvent, listener: CarouselListener) => CarouselApi;
  scrollNext: () => void;
  scrollPrev: () => void;
  scrollSnapList: () => number[];
  scrollTo: (index: number) => void;
  selectedScrollSnap: () => number;
}

function createCarouselApi(controller: CarouselController): CarouselApi {
  const listeners = new Map<CarouselListener, () => void>();
  const api: CarouselApi = {
    controller,
    canScrollNext: () => controller.canNext(),
    canScrollPrev: () => controller.canPrevious(),
    scrollNext: () => {
      controller.next();
    },
    scrollPrev: () => {
      controller.previous();
    },
    scrollTo: (index) => {
      controller.setPage(index + 1);
    },
    selectedScrollSnap: () => (controller.getPage() ?? 1) - 1,
    scrollSnapList: () =>
      Array.from({ length: controller.getPageCount() ?? 0 }, (_, i) => i),
    on: (_event, listener) => {
      if (!listeners.has(listener)) {
        listeners.set(
          listener,
          controller.subscribe(() => listener(api))
        );
      }
      return api;
    },
    off: (_event, listener) => {
      listeners.get(listener)?.();
      listeners.delete(listener);
      return api;
    },
  };
  return api;
}

type Orientation = "horizontal" | "vertical";

const OrientationContext = createContext<Orientation>("horizontal");

export interface CarouselProps
  extends Omit<UiCarouselProps, "className" | "orientation"> {
  className?: string;
  /** embla options: `loop`, `align`, `dragFree`, `skipSnaps`, `startIndex`, `slidesToScroll`, `axis` and `watchDrag` map to UI SDK. */
  opts?: CarouselOptions;
  orientation?: Orientation;
  /** embla plugins aren't supported. For autoplay, use `defaultPlaying` and `interval`. */
  plugins?: unknown;
  /** Receives an embla-like API on UI SDK's controller. Prefer `controller`. */
  setApi?: (api: CarouselApi) => void;
}

/**
 * Embla's `opts`, `orientation` and `setApi` keep working. UI SDK's own
 * props (`page`, `onPageChange`, `defaultPlaying`, `interval`, `controller`,
 * …) pass through. Name it with `aria-label`.
 */
function Carousel({
  align,
  children,
  className,
  controller,
  defaultPage,
  drag,
  dragFree,
  loop,
  opts,
  orientation,
  plugins: _plugins,
  setApi,
  skipSnaps,
  slidesPerPage,
  ...props
}: CarouselProps) {
  const [ownController] = useState(createCarouselController);
  const activeController = controller ?? ownController;
  const api = useMemo(
    () => createCarouselApi(activeController),
    [activeController]
  );

  useEffect(() => {
    setApi?.(api);
  }, [api, setApi]);

  const resolvedOrientation: Orientation =
    orientation ?? (opts?.axis === "y" ? "vertical" : "horizontal");
  const startPage =
    opts?.startIndex === undefined ? undefined : opts.startIndex + 1;

  return (
    <OrientationContext.Provider value={resolvedOrientation}>
      <UiCarousel
        align={align ?? opts?.align}
        className={cn("relative", className)}
        controller={activeController}
        defaultPage={defaultPage ?? startPage}
        drag={drag ?? opts?.watchDrag}
        dragFree={dragFree ?? opts?.dragFree}
        loop={loop ?? opts?.loop}
        orientation={resolvedOrientation}
        skipSnaps={skipSnaps ?? opts?.skipSnaps}
        slidesPerPage={slidesPerPage ?? opts?.slidesToScroll}
        {...props}
      >
        {children}
      </UiCarousel>
    </OrientationContext.Provider>
  );
}

const MARGIN_TOKEN = /^(?:[\w-]+:)*-?m[lt]-/;

/**
 * Splits the negative start margin (`-ml-4`, or a caller's `-ml-1`) off the
 * content's classes. It goes on the viewport instead, so slides with a
 * matching `pl-*` snap with their card flush against the edge, as with embla.
 */
function splitMargin(className: string) {
  const tokens = className.split(/\s+/).filter(Boolean);
  return {
    margin: tokens.filter((token) => MARGIN_TOKEN.test(token)).join(" "),
    rest: tokens.filter((token) => !MARGIN_TOKEN.test(token)).join(" "),
  };
}

type UiContentProps = React.ComponentProps<typeof UiCarouselContent>;

export interface CarouselContentProps
  extends Omit<UiContentProps, "className"> {
  className?: string;
}

function CarouselContent({ className, ...props }: CarouselContentProps) {
  const orientation = useContext(OrientationContext);
  const { margin, rest } = splitMargin(className ?? "");

  // The outer div clips like embla's viewport did; the scroller inside starts
  // a margin earlier, so each slide's padding sits outside the clip.
  return (
    <div className="overflow-hidden">
      <UiCarouselViewport
        className={cn(
          "[scrollbar-width:none]",
          orientation === "horizontal" ? "-ml-4" : "-mt-4",
          margin
        )}
      >
        <UiCarouselContent
          className={cn(
            "flex",
            orientation === "vertical" && "flex-col",
            rest
          )}
          {...props}
        />
      </UiCarouselViewport>
    </div>
  );
}

type UiItemProps = React.ComponentProps<typeof UiCarouselItem>;

export interface CarouselItemProps extends Omit<UiItemProps, "className"> {
  className?: string;
}

function CarouselItem({ className, ...props }: CarouselItemProps) {
  const orientation = useContext(OrientationContext);

  return (
    <UiCarouselItem
      className={cn(
        "min-w-0 shrink-0 grow-0 basis-full",
        orientation === "horizontal" ? "pl-4" : "pt-4",
        className
      )}
      {...props}
    />
  );
}

// The look of the 8bit outline icon Button the Radix version used.
const stepButtonClasses =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50 size-9 rounded-none active:translate-y-1 transition-transform relative inline-flex items-center justify-center gap-1.5 border-none mx-1 my-0 retro";

function IconButtonFrame() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none contents"
      data-slot="button-decorations"
    >
      <span className="absolute top-0 left-0 h-[5px] w-full bg-foreground md:h-1.5 dark:bg-ring" />
      <span className="absolute bottom-0 h-[5px] w-full bg-foreground md:h-1.5 dark:bg-ring" />
      <span className="absolute top-1 -left-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
      <span className="absolute bottom-1 -left-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
      <span className="absolute top-1 -right-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
      <span className="absolute -right-1 bottom-1 h-1/2 w-[5px] bg-foreground md:w-1.5 dark:bg-ring" />
    </span>
  );
}

type UiStepProps = React.ComponentProps<typeof UiCarouselPrevious>;

export interface CarouselStepProps extends Omit<UiStepProps, "className"> {
  className?: string;
  /** Radix-era 8bit Button props; the step keeps the outline icon look. */
  size?: string;
  variant?: string;
}

function CarouselPrevious({
  className,
  size: _size,
  variant: _variant,
  ...props
}: CarouselStepProps) {
  const orientation = useContext(OrientationContext);

  return (
    <UiCarouselPrevious
      className={cn(
        stepButtonClasses,
        orientation === "horizontal"
          ? "top-1/2 -left-10 md:-left-14 -translate-y-1/2 active:-translate-y-1 w-8 h-9 md:w-9 md:h-10 "
          : "-top-12 left-1/2 -translate-x-1/2 rotate-90 w-8 h-10 md:w-9 md:h-11",
        "absolute rounded-none aspect-square grid place-items-center",
        className
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        color="currentColor"
        fill="currentColor"
        height="50"
        stroke="currentColor"
        strokeWidth="0.25"
        viewBox="0 0 256 256"
        width="50"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect height="14" rx="1" width="14" x="64" y="120" />
        <rect height="14" rx="1" width="14" x="96" y="120" />
        <rect height="14" rx="1" width="14" x="80" y="120" />
        <rect height="14" rx="1" width="14" x="112" y="120" />
        <rect height="14" rx="1" width="14" x="144" y="120" />
        <rect height="14" rx="1" width="14" x="160" y="120" />
        <rect height="14" rx="1" width="14" x="80" y="104" />
        <rect height="14" rx="1" width="14" x="96" y="88" />
        <rect height="14" rx="1" width="14" x="112" y="72" />
        <rect height="14" rx="1" width="14" x="80" y="136" />
        <rect height="14" rx="1" width="14" x="96" y="152" />
        <rect height="14" rx="1" width="14" x="112" y="168" />
        <rect height="14" rx="1" width="14" x="176" y="120" />
        <rect height="14" rx="1" width="14" x="128" y="120" />
      </svg>
      <span className="sr-only">Previous slide</span>
      <IconButtonFrame />
    </UiCarouselPrevious>
  );
}

function CarouselNext({
  className,
  size: _size,
  variant: _variant,
  ...props
}: CarouselStepProps) {
  const orientation = useContext(OrientationContext);

  return (
    <UiCarouselNext
      className={cn(
        stepButtonClasses,
        orientation === "horizontal"
          ? "top-1/2 -right-10 md:-right-14 -translate-y-1/2 active:-translate-y-1 aspect-square shrink-0 w-8 h-9 md:w-9 md:h-10 "
          : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90 w-8 h-10 md:w-9 md:h-11",
        "absolute rounded-none aspect-square grid place-items-center",
        className
      )}
      {...props}
    >
      <svg
        aria-hidden="true"
        className="block"
        color="currentColor"
        fill="currentColor"
        height="50"
        stroke="currentColor"
        strokeWidth="0.25"
        viewBox="0 0 256 256"
        width="50"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect height="14" rx="1" width="14" x="64" y="120" />
        <rect height="14" rx="1" width="14" x="96" y="120" />
        <rect height="14" rx="1" width="14" x="80" y="120" />
        <rect height="14" rx="1" width="14" x="112" y="120" />
        <rect height="14" rx="1" width="14" x="144" y="120" />
        <rect height="14" rx="1" width="14" x="160" y="120" />
        <rect height="14" rx="1" width="14" x="160" y="136" />
        <rect height="14" rx="1" width="14" x="144" y="152" />
        <rect height="14" rx="1" width="14" x="128" y="72" />
        <rect height="14" rx="1" width="14" x="128" y="168" />
        <rect height="14" rx="1" width="14" x="176" y="120" />
        <rect height="14" rx="1" width="14" x="160" y="104" />
        <rect height="14" rx="1" width="14" x="144" y="88" />
        <rect height="14" rx="1" width="14" x="128" y="120" />
      </svg>
      <span className="sr-only">Next slide</span>
      <IconButtonFrame />
    </UiCarouselNext>
  );
}

type UiPlayToggleProps = React.ComponentProps<typeof UiCarouselPlayToggle>;

export interface CarouselPlayToggleProps
  extends Omit<UiPlayToggleProps, "children" | "className"> {
  className?: string;
}

/** Starts and stops rotation (with `defaultPlaying` or `playing` on the carousel). */
function CarouselPlayToggle({ className, ...props }: CarouselPlayToggleProps) {
  return (
    <UiCarouselPlayToggle
      className={cn(
        "retro relative inline-flex h-8 items-center justify-center border-y-4 border-dashed border-transparent px-2 text-xs hover:border-foreground focus-visible:border-foreground focus-visible:outline-none dark:hover:border-ring dark:focus-visible:border-ring",
        className
      )}
      {...props}
    >
      {(state) => (state.playing ? "Pause" : "Play")}
    </UiCarouselPlayToggle>
  );
}

export {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  CarouselPlayToggle,
};
