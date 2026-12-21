import type { ReactNode, Ref } from "react";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

export interface FrameProps {
  /** Links that work without JavaScript (Home, Docs). */
  actions: ReactNode;
  /** False keeps just-revealed actions from taking a tap. */
  armed?: boolean;
  heading: ReactNode;
  /** The "wake me" hint shown while the scene plays. */
  hint?: ReactNode;
  hintRef?: Ref<HTMLDivElement>;
  /** The scene's own line, shown above the heading. */
  line: string;
  panelRef?: Ref<HTMLDivElement>;
  /** The search action, or a same-sized placeholder until it can work. */
  search: ReactNode;
  sleeping?: boolean;
  stage?: ReactNode;
}

/**
 * The 404 layout, shared by the first render (before any client code loads)
 * and the wake panel, so swapping one for the other moves nothing. The
 * hint and the panel share one grid cell, which keeps the taller panel's
 * space reserved while it is tucked away.
 */
export function Frame({
  actions,
  armed = true,
  heading,
  hint,
  hintRef,
  line,
  panelRef,
  search,
  sleeping = false,
  stage,
}: FrameProps) {
  return (
    <section
      className="retro flex w-full flex-col items-center gap-8 px-4 py-10 md:py-16"
      data-state={sleeping ? "sleeping" : "awake"}
    >
      <div className="relative aspect-[4/3] w-full max-w-3xl overflow-hidden border-4 border-foreground bg-card sm:aspect-[16/7] dark:border-ring">
        {stage}
      </div>

      <div className="grid w-full max-w-3xl">
        <div
          className={cn(
            "flex flex-col items-center justify-start gap-4 text-center transition-opacity [grid-area:1/1]",
            sleeping ? "opacity-100" : "pointer-events-none opacity-0"
          )}
          data-slot="wake-hint"
          inert={!sleeping}
          ref={hintRef}
        >
          {hint}
        </div>

        <div
          className={cn(
            "flex flex-col items-center gap-5 text-center transition-opacity [grid-area:1/1] focus-within:opacity-100",
            sleeping && "opacity-0",
            (sleeping || !armed) && "pointer-events-none"
          )}
          data-slot="wake-panel"
          ref={panelRef}
        >
          <p className="text-muted-foreground text-xs">{line}</p>
          {heading}
          <nav
            aria-label="Ways out"
            className="flex w-full flex-col items-stretch gap-6 px-2 sm:w-auto sm:flex-row sm:items-center sm:gap-8"
          >
            {actions}
            {search}
          </nav>
        </div>
      </div>
    </section>
  );
}

/** Size of each action in the "Ways out" row: 44 px tall, full width on phones. */
export const ACTION_CLASS = "h-11 w-full sm:w-auto";
