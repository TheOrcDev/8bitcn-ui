"use client";

/**
 * 8bitcn toast. Usage (the install printed it too):
 *
 * import { toast } from "@/components/ui/8bit/toast";
 *
 * toast("Saved", { description: "Your settings are stored." });
 *
 * Also exports: Toaster.
 * - Call toast() from a client event handler. It mounts its own region the first time it runs: no Toaster needed in your layout. Render <Toaster side="top" align="center" /> yourself only to move it.
 * - toast.dismiss(id) closes one; toast() returns the id.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/toast)
 */

import {
  ToastRegion as UiToastRegion,
  Toast as UiToast,
  ToastTitle as UiToastTitle,
  toast as uiToast,
} from "@ui-sdk/react/toast";
import { type ComponentProps, useLayoutEffect } from "react";
import { createRoot, type Root } from "react-dom/client";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

/** Sonner's default, which the Radix-era toast used. */
const DURATION = 4000;

type ToastOptions = Parameters<typeof uiToast>[1];

/** Toasters on the page; `toast()` mounts its own while there are none. */
let mountedToasters = 0;
let ownRoot: Root | null = null;

/**
 * UI SDK shows toasts in a region. Sonner needed its Toaster in your layout;
 * this one mounts itself the first time `toast()` runs, unless you render
 * `<Toaster />` yourself, for example to change its `side` or `align`.
 */
function ensureToaster() {
  if (mountedToasters > 0 || ownRoot || typeof document === "undefined") {
    return;
  }
  const host = document.createElement("div");
  host.dataset.slot = "toaster-host";
  document.body.append(host);
  ownRoot = createRoot(host);
  ownRoot.render(<Toaster />);
}

/** Shows `title` in an 8-bit toast and returns its id. */
export function toast(title: string, options?: ToastOptions) {
  ensureToaster();
  return uiToast(title, { duration: DURATION, ...options });
}

toast.dismiss = (id?: string) => uiToast.dismiss(id);

type ToasterProps = Omit<
  ComponentProps<typeof UiToastRegion>,
  "children" | "className"
> & {
  className?: string;
};

/** The region the toasts stack in: bottom right, 24px in, as Sonner's was. */
export function Toaster({
  align = "end",
  className,
  side = "bottom",
  ...props
}: ToasterProps) {
  // Counted in the commit, not after it: a press right after a Toaster
  // mounts (a remount, a route change) must find it, or toast() would add a
  // second region of its own.
  useLayoutEffect(() => {
    mountedToasters += 1;
    return () => {
      mountedToasters -= 1;
    };
  }, []);

  return (
    <UiToastRegion
      align={align}
      className={cn(
        "fixed z-[100] w-[356px] h-(--toast-front-height) data-expanded:h-[calc(var(--toast-stack-height)+(var(--toast-count)-1)*14px)]",
        "data-[side=bottom]:bottom-6 data-[side=top]:top-6 data-[align=end]:right-6 data-[align=start]:left-6 data-[align=center]:left-1/2 data-[align=center]:-translate-x-1/2",
        "max-sm:inset-x-4 max-sm:w-auto max-sm:data-[align=center]:translate-x-0 max-sm:data-[side=bottom]:bottom-4 max-sm:data-[side=top]:top-4",
        className
      )}
      side={side}
      {...props}
    >
      {() => (
        <UiToast className="retro absolute inset-x-0 bottom-0 z-[calc(100-var(--toast-index))] select-none [--y:calc(var(--toast-index)*-14px)] [scale:calc(1-var(--toast-index)*0.05)] [translate:var(--toast-swipe-x,0px)_calc(var(--y)+var(--toast-swipe-y,0px))] transition-[translate,scale,opacity] duration-400 data-expanded:[--y:calc(-1*(var(--toast-offset)+var(--toast-index)*14px))] data-expanded:[scale:1] data-starting-style:transition-none data-starting-style:data-front:[--y:100%] data-ending-style:opacity-0 data-swiping:transition-none [&:not([data-front])]:data-starting-style:opacity-0 motion-reduce:transition-opacity">
          <div className="flex rounded-lg bg-background shadow-lg ring-1 ring-black/5 w-full md:max-w-[364px] items-center p-4">
            <div className="flex flex-1 items-center">
              <div className="w-full">
                <UiToastTitle
                  className="text-sm font-medium"
                  render={<p />}
                />
              </div>
            </div>
          </div>

          <div className="absolute -top-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute -top-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute -bottom-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute -bottom-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute top-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute top-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute bottom-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute bottom-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute top-1 -left-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute bottom-1 -left-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute top-1 -right-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
          <div className="absolute bottom-1 -right-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
        </UiToast>
      )}
    </UiToastRegion>
  );
}
