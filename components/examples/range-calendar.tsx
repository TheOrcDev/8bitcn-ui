"use client";

import { useState } from "react";

import { Calendar, type DateRange } from "@/components/ui/8bit/calendar";

export function RangeCalendar() {
  const [date, setDate] = useState<DateRange | undefined>(() => ({
    from: new Date(2025, 5, 12),
    to: new Date(2025, 5, 12),
  }));

  return (
    <Calendar
      aria-label="Trip dates"
      defaultMonth={date?.from}
      mode="range"
      numberOfMonths={2}
      onSelect={setDate}
      selected={date}
    />
  );
}
