"use client";

import {
  DatePickerContent,
  DatePickerTrigger,
  DatePicker as UiDatePicker,
} from "@ui-sdk/react/date-picker";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { type HTMLAttributes, useState } from "react";
import { Button } from "@/components/ui/8bit/button";
import {
  CalendarMonths,
  fromISODate,
  toISODate,
} from "@/components/ui/8bit/calendar";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

interface DatePickerProps extends HTMLAttributes<HTMLDivElement> {
  /** Names the picker for screen readers and agents. */
  label?: string;
}

/**
 * A UI SDK date picker: an 8-bit button shows the date, and the popup holds
 * the 8-bit calendar. Agents open it with `setOpen` and pick with `setValue`
 * (an ISO date).
 */
export function DatePicker({
  className,
  label = "Launch date",
}: DatePickerProps) {
  const [date, setDate] = useState<Date>();

  return (
    <UiDatePicker
      aria-label={label}
      className="w-full max-w-[310px]"
      locale="en-US"
      onValueChange={(next) =>
        setDate(typeof next === "string" ? fromISODate(next) : undefined)
      }
      role="group"
      value={date ? toISODate(date) : null}
      weekdayFormat="two-letter"
    >
      <Button
        asChild
        className={cn(
          "w-full max-w-[310px] justify-start text-left font-normal",
          !date && "text-muted-foreground",
          className
        )}
        variant="outline"
      >
        {/* UI SDK names the trigger "Choose date"; it shows the date. */}
        <DatePickerTrigger>
          <CalendarIcon className="mr-2 size-4" />
          <span className="truncate">
            {date ? format(date, "PPP") : <span>Pick a date</span>}
          </span>
        </DatePickerTrigger>
      </Button>
      <DatePickerContent
        className={cn(
          // The 8bit PopoverContent look, set in full: UI SDK's layer resets
          // a popup's margin, padding, border, background and overflow.
          "retro relative z-50 m-0 w-max overflow-visible rounded-none border border-foreground border-y-6 bg-card p-0 text-popover-foreground shadow-md outline-hidden dark:border-ring",
          "transition-[opacity,scale] duration-150 data-ending-style:scale-95 data-starting-style:scale-95 data-ending-style:opacity-0 data-starting-style:opacity-0"
        )}
        sideOffset={8}
      >
        <div className="relative w-max border-foreground border-y-0 bg-popover dark:border-ring">
          <div className="group/calendar retro w-fit bg-transparent p-3 [--cell-size:--spacing(8)]">
            <CalendarMonths />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -mx-1.5 border-foreground border-x-6 dark:border-ring"
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -mx-1.5 border-foreground border-x-6 dark:border-ring"
        />
      </DatePickerContent>
    </UiDatePicker>
  );
}
