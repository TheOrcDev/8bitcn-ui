"use client";

import { useEffect, useState } from "react";

import { Calendar, type DateRange } from "../ui/8bit/calendar";

export function CalendarExample() {
  // Today is picked after mount: the docs page is prerendered, and hydration
  // keeps the server's attributes, so a render-time date shows the build day.
  const [date, setDate] = useState<Date | undefined>();
  useEffect(() => {
    setDate(new Date());
  }, []);
  return (
    <Calendar
      aria-label="Quest date"
      className="h-max w-full bg-card"
      mode="single"
      onSelect={setDate}
      selected={date}
    />
  );
}

export function CalendarRangeExample() {
  const [range, setRange] = useState<DateRange | undefined>(() => ({
    from: new Date(2026, 9, 12),
    to: new Date(2026, 9, 16),
  }));
  return (
    <Calendar
      aria-label="Raid window"
      defaultMonth={new Date(2026, 9, 1)}
      disabled={{ dayOfWeek: [0, 6] }}
      excludeDisabled
      mode="range"
      onSelect={setRange}
      selected={range}
    />
  );
}
