"use client";

import { Calendar as CalendarIcon } from "lucide-react";
import { useSyncExternalStore } from "react";

import { DatePicker } from "@/components/examples/date-picker";
import { Button } from "@/components/ui/8bit/button";
import { cn } from "@/lib/utils";

const subscribeNever = () => () => {
  // Nothing changes after hydration.
};
const onClient = () => true;
const onServer = () => false;

interface ShowcaseDatePickerProps {
  className?: string;
}

/**
 * The UI SDK date picker reads today's date and renders a portal as it
 * mounts; neither can run in the landing page's static prerender. The server
 * renders the closed picker's exact look instead, and the browser renders the
 * live picker (the showcase column mounts on the client).
 */
export function ShowcaseDatePicker({ className }: ShowcaseDatePickerProps) {
  const isClient = useSyncExternalStore(subscribeNever, onClient, onServer);

  if (isClient) {
    return <DatePicker className={className} />;
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: Mirrors the live picker's markup, a div with role="group".
    <div
      aria-label="Launch date"
      className="w-full max-w-[310px]"
      data-slot="date-picker"
      role="group"
    >
      <Button
        aria-label="Choose date"
        className={cn(
          "w-full max-w-[310px] justify-start text-left font-normal text-muted-foreground",
          className
        )}
        type="button"
        variant="outline"
      >
        <CalendarIcon className="mr-2 size-4" />
        <span className="truncate">
          <span>Pick a date</span>
        </span>
      </Button>
    </div>
  );
}
