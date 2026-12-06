"use client";

import * as React from "react";

import { Toggle } from "@ui-sdk/react/toggle";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

interface RetroModeSwitcherProps {
  className?: string;
  /** The toggle's accessible name. Give each switcher on a page its own. */
  label?: string;
}

const subscribeNoop = () => () => undefined;

/** False on the server and during hydration, true once mounted. */
function useMounted() {
  return React.useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
}

// The 8bit ghost Button's classes, inlined so the switcher is one UI SDK
// toggle (the order matters: later classes win, as in the Button).
const switcherClasses = cn(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
  "h-9 px-4 py-2 has-[>svg]:px-3",
  "rounded-none active:translate-y-1 transition-transform relative inline-flex items-center justify-center gap-1.5 border-none",
  "retro",
  "group/toggle h-8 w-8 px-0"
);

/**
 * A UI SDK toggle: pressed means dark mode. Agents read `pressed` and the
 * `data-mode` attribute, and switch with `setPressed`.
 */
export function RetroModeSwitcher({
  className,
  label = "Dark mode",
}: RetroModeSwitcherProps) {
  const { setTheme, resolvedTheme } = useTheme();
  // next-themes only knows the theme in the browser: render "light" until
  // mounted so the server and the first client render agree.
  const mounted = useMounted();
  const mode = mounted && resolvedTheme === "dark" ? "dark" : "light";

  const onPressedChange = React.useCallback(
    (pressed: boolean) => {
      setTheme(pressed ? "dark" : "light");
    },
    [setTheme]
  );

  return (
    <Toggle
      aria-label={label}
      className={switcherClasses}
      data-mode={mode}
      onPressedChange={onPressedChange}
      pressed={mode === "dark"}
    >
      <svg
        width="50"
        height="50"
        viewBox="0 0 256 256"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        stroke="currentColor"
        strokeWidth="0.25"
        className={cn("size-8 hidden [html.dark_&]:block", className)}
        aria-hidden="true"
      >
        <rect x="120" y="88" width="14" height="14" rx="1"></rect>
        <rect x="104" y="88" width="14" height="14" rx="1"></rect>
        <rect x="88" y="104" width="14" height="14" rx="1"></rect>
        <rect x="88" y="120" width="14" height="14" rx="1"></rect>
        <rect x="88" y="136" width="14" height="14" rx="1"></rect>
        <rect x="136" y="88" width="14" height="14" rx="1"></rect>
        <rect x="120" y="152" width="14" height="14" rx="1"></rect>
        <rect x="104" y="152" width="14" height="14" rx="1"></rect>
        <rect x="136" y="152" width="14" height="14" rx="1"></rect>
        <rect x="152" y="104" width="14" height="14" rx="1"></rect>
        <rect x="168" y="72" width="14" height="14" rx="1"></rect>
        <rect x="168" y="168" width="14" height="14" rx="1"></rect>
        <rect x="72" y="168" width="14" height="14" rx="1"></rect>
        <rect x="72" y="72" width="14" height="14" rx="1"></rect>
        <rect x="120" y="56" width="14" height="14" rx="1"></rect>
        <rect x="56" y="120" width="14" height="14" rx="1"></rect>
        <rect x="120" y="184" width="14" height="14" rx="1"></rect>
        <rect x="184" y="120" width="14" height="14" rx="1"></rect>
        <rect x="40" y="120" width="14" height="14" rx="1"></rect>
        <rect x="120" y="40" width="14" height="14" rx="1"></rect>
        <rect x="120" y="200" width="14" height="14" rx="1"></rect>
        <rect x="184" y="184" width="14" height="14" rx="1"></rect>
        <rect x="56" y="184" width="14" height="14" rx="1"></rect>
        <rect x="184" y="56" width="14" height="14" rx="1"></rect>
        <rect x="56" y="56" width="14" height="14" rx="1"></rect>
        <rect x="200" y="120" width="14" height="14" rx="1"></rect>
        <rect x="152" y="120" width="14" height="14" rx="1"></rect>
        <rect x="152" y="136" width="14" height="14" rx="1"></rect>
      </svg>
      <svg
        width="50"
        height="50"
        viewBox="0 0 256 256"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        stroke="currentColor"
        strokeWidth="0.25"
        className={cn("hidden [html.light_&]:block size-8", className)}
        aria-hidden="true"
      >
        <rect x="104" y="56" width="14" height="14" rx="1"></rect>
        <rect x="88" y="56" width="14" height="14" rx="1"></rect>
        <rect x="72" y="72" width="14" height="14" rx="1"></rect>
        <rect x="88" y="72" width="14" height="14" rx="1"></rect>
        <rect x="88" y="88" width="14" height="14" rx="1"></rect>
        <rect x="72" y="88" width="14" height="14" rx="1"></rect>
        <rect x="56" y="104" width="14" height="14" rx="1"></rect>
        <rect x="88" y="104" width="14" height="14" rx="1"></rect>
        <rect x="72" y="104" width="14" height="14" rx="1"></rect>
        <rect x="56" y="136" width="14" height="14" rx="1"></rect>
        <rect x="88" y="136" width="14" height="14" rx="1"></rect>
        <rect x="72" y="136" width="14" height="14" rx="1"></rect>
        <rect x="56" y="120" width="14" height="14" rx="1"></rect>
        <rect x="88" y="120" width="14" height="14" rx="1"></rect>
        <rect x="104" y="120" width="14" height="14" rx="1"></rect>
        <rect x="72" y="120" width="14" height="14" rx="1"></rect>
        <rect x="88" y="56" width="14" height="14" rx="1"></rect>
        <rect x="104" y="136" width="14" height="14" rx="1"></rect>
        <rect x="72" y="152" width="14" height="14" rx="1"></rect>
        <rect x="104" y="152" width="14" height="14" rx="1"></rect>
        <rect x="120" y="136" width="14" height="14" rx="1"></rect>
        <rect x="88" y="152" width="14" height="14" rx="1"></rect>
        <rect x="168" y="152" width="14" height="14" rx="1"></rect>
        <rect x="184" y="136" width="14" height="14" rx="1"></rect>
        <rect x="120" y="152" width="14" height="14" rx="1"></rect>
        <rect x="152" y="152" width="14" height="14" rx="1"></rect>
        <rect x="136" y="152" width="14" height="14" rx="1"></rect>
        <rect x="72" y="168" width="14" height="14" rx="1"></rect>
        <rect x="104" y="168" width="14" height="14" rx="1"></rect>
        <rect x="88" y="168" width="14" height="14" rx="1"></rect>
        <rect x="168" y="168" width="14" height="14" rx="1"></rect>
        <rect x="120" y="168" width="14" height="14" rx="1"></rect>
        <rect x="152" y="168" width="14" height="14" rx="1"></rect>
        <rect x="136" y="168" width="14" height="14" rx="1"></rect>
        <rect x="104" y="184" width="14" height="14" rx="1"></rect>
        <rect x="120" y="184" width="14" height="14" rx="1"></rect>
        <rect x="136" y="184" width="14" height="14" rx="1"></rect>
        <rect x="184" y="152" width="14" height="14" rx="1"></rect>
      </svg>
    </Toggle>
  );
}
