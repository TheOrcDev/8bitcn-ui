"use client";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from "@ui-sdk/react/combobox";
import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

const frameworks = [
  {
    value: "next.js",
    label: "Next.js",
  },
  {
    value: "sveltekit",
    label: "SvelteKit",
  },
  {
    value: "nuxt.js",
    label: "Nuxt.js",
  },
  {
    value: "remix",
    label: "Remix",
  },
  {
    value: "astro",
    label: "Astro",
  },
];

/** Closes people choose on purpose; an outside press or Tab moves focus itself. */
const RETURNS_FOCUS = new Set([
  "close-press",
  "escape-key",
  "imperative",
  "item-press",
  "trigger-press",
]);

const frameworkLabel = (value: string) =>
  frameworks.find((framework) => framework.value === value)?.label ?? value;

const pixelCorners = [
  "absolute -top-1.5 w-1/2 left-1.5 h-1.5",
  "absolute -top-1.5 w-1/2 right-1.5 h-1.5",
  "absolute -bottom-1.5 w-1/2 left-1.5 h-1.5",
  "absolute -bottom-1.5 w-1/2 right-1.5 h-1.5",
  "absolute top-0 left-0 size-1.5",
  "absolute top-0 right-0 size-1.5",
  "absolute bottom-0 left-0 size-1.5",
  "absolute bottom-0 right-0 size-1.5",
  "absolute top-1.5 -left-1.5 h-1/2 w-1.5",
  "absolute top-1.5 -right-1.5 h-1/2 w-1.5",
  "absolute bottom-1.5 -left-1.5 h-1/2 w-1.5",
  "absolute bottom-1.5 -right-1.5 h-1/2 w-1.5",
] as const;

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      height="30"
      stroke="currentColor"
      strokeWidth="0.25"
      viewBox="0 0 256 256"
      width="30"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect height="14" rx="1" width="14" x="88" y="56" />
      <rect height="14" rx="1" width="14" x="72" y="72" />
      <rect height="14" rx="1" width="14" x="56" y="88" />
      <rect height="14" rx="1" width="14" x="56" y="104" />
      <rect height="14" rx="1" width="14" x="56" y="120" />
      <rect height="14" rx="1" width="14" x="72" y="136" />
      <rect height="14" rx="1" width="14" x="88" y="152" />
      <rect height="14" rx="1" width="14" x="104" y="152" />
      <rect height="14" rx="1" width="14" x="120" y="152" />
      <rect height="14" rx="1" width="14" x="136" y="136" />
      <rect height="14" rx="1" width="14" x="152" y="120" />
      <rect height="14" rx="1" width="14" x="152" y="104" />
      <rect height="14" rx="1" width="14" x="152" y="88" />
      <rect height="14" rx="1" width="14" x="136" y="72" />
      <rect height="14" rx="1" width="14" x="120" y="56" />
      <rect height="14" rx="1" width="14" x="104" y="56" />
      <rect height="14" rx="1" width="14" x="152" y="152" />
      <rect height="14" rx="1" width="14" x="168" y="168" />
      <rect height="14" rx="1" width="14" x="184" y="184" />
    </svg>
  );
}

function CheckIcon({ visible }: { visible: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("mr-2 size-6", visible ? "opacity-100" : "opacity-0")}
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
        transform="rotate(90 80 128)"
        width="14"
        x="80"
        y="128"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 96 144)"
        width="14"
        x="96"
        y="144"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 112 160)"
        width="14"
        x="112"
        y="160"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 128 144)"
        width="14"
        x="128"
        y="144"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 144 128)"
        width="14"
        x="144"
        y="128"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 160 112)"
        width="14"
        x="160"
        y="112"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 176 96)"
        width="14"
        x="176"
        y="96"
      />
      <rect
        height="14"
        rx="1"
        transform="rotate(90 192 80)"
        width="14"
        x="192"
        y="80"
      />
    </svg>
  );
}

/**
 * A UI SDK combobox: an 8-bit button shows the choice, and the popup holds the
 * search field and the list. Agents type with `setQuery` and pick with
 * `setValue` on "Framework".
 */
export function ComboBoxExample() {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState("");
  const [value, setValue] = useState<string | null>(null);

  return (
    <Combobox<string>
      // Like cmdk, open with the first (or chosen) item highlighted.
      autoHighlight="always"
      itemToLabel={frameworkLabel}
      onOpenChange={(open, details) => {
        if (open) {
          setQuery("");
        } else if (RETURNS_FOCUS.has(details.reason)) {
          // The search field leaves with the popup: hand focus back to the
          // button right away, not once the popup has faded.
          trigger?.focus();
        }
      }}
      onQueryChange={setQuery}
      onValueChange={(next) => setValue(next as string | null)}
      query={query}
      value={value}
    >
      <Button asChild className="w-auto px-10" variant="outline">
        <ComboboxTrigger aria-label="Framework" ref={setTrigger}>
          <div className="flex items-center">
            <ComboboxValue>
              {(state) => state.label || "Select framework..."}
            </ComboboxValue>
            <ChevronsUpDown className="absolute right-4 size-4 shrink-0 opacity-50" />
          </div>
        </ComboboxTrigger>
      </Button>
      <ComboboxContent
        align="center"
        anchor={trigger}
        className={cn(
          // The 8bit PopoverContent look, set in full: UI SDK's layer resets
          // a popup's margin, padding, border, background and size.
          "z-50 w-72 rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-hidden",
          "retro relative m-0 overflow-visible rounded-none border-foreground border-y-6 bg-card dark:border-ring",
          "w-auto p-0 md:w-[320px]",
          "transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0"
        )}
        sideOffset={8}
      >
        <div className="!p-0 relative">
          <div className="!w-full retro flex h-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground">
            <div className="flex h-10 items-center gap-2 border-b px-3">
              <SearchIcon />
              <ComboboxInput
                aria-label="Search framework"
                autoFocus
                className="flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Search framework..."
              />
            </div>
            <ComboboxEmpty className="py-6 text-center text-sm empty:hidden">
              No framework found.
            </ComboboxEmpty>
            <ComboboxList className="retro max-h-[320px] scroll-py-1 overflow-y-auto overflow-x-hidden">
              <div className="retro overflow-hidden p-1 text-foreground">
                {frameworks.map((framework) => (
                  <ComboboxItem
                    className={cn(
                      "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden data-disabled:pointer-events-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0",
                      "rounded-none border-ring/0 border-y-3 border-dashed hover:border-foreground dark:hover:border-ring"
                    )}
                    key={framework.value}
                    label={framework.label}
                    value={framework.value}
                  >
                    <CheckIcon visible={value === framework.value} />
                    {framework.label}
                  </ComboboxItem>
                ))}
              </div>
            </ComboboxList>
          </div>
          {pixelCorners.map((corner) => (
            <div
              aria-hidden="true"
              className={cn(corner, "bg-foreground dark:bg-ring")}
              key={corner}
            />
          ))}
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -mx-1.5 border-foreground border-x-6 dark:border-ring"
        />
      </ComboboxContent>
    </Combobox>
  );
}
