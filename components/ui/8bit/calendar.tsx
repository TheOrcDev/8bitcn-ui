"use client";

/**
 * 8bitcn calendar. Usage (the install printed it too):
 *
 * import { Calendar } from "@/components/ui/8bit/calendar";
 *
 * <Calendar mode="single" selected={date} onSelect={setDate} disabled={{ before: new Date() }} />
 *
 * Also exports: toISODate, fromISODate, CalendarMonths.
 * - mode: single | multiple | range. selected/onSelect take a Date, a Date[] or { from, to? }; onSelect gets undefined when cleared. Pass selected to control it, omit it to leave it uncontrolled.
 * - disabled takes react-day-picker matchers (a Date, a list, { before }, { after }, { from, to }, { dayOfWeek }, a function) or true. Also month/onMonthChange, numberOfMonths, captionLayout="dropdown".
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/calendar)
 */

import {
  CalendarDay,
  type CalendarDayState,
  CalendarGrid,
  CalendarHeading,
  type CalendarMode,
  CalendarNext,
  CalendarPrevious,
  type CalendarValue,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  createCalendarController,
  type DateMatcher,
  Calendar as UiCalendar,
} from "@ui-sdk/react/calendar";
import { cva, type VariantProps } from "class-variance-authority";
import { type ComponentProps, useState } from "react";

import { cn } from "@/lib/utils";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import "@/components/ui/8bit/styles/retro.css";

export const calendarVariants = cva("", {
  variants: {
    font: {
      normal: "",
      retro: "retro",
    },
  },
  defaultVariants: {
    font: "retro",
  },
});

/** A range of dates, like react-day-picker's: `to` is unset until it ends. */
export interface DateRange {
  from: Date | undefined;
  to?: Date | undefined;
}

/**
 * Dates that can't be picked, like react-day-picker's `disabled` matchers:
 * `true` for every date, a date, a list, `{ from, to }`, `{ before }`,
 * `{ after }`, `{ dayOfWeek }`, or a function.
 */
export type Matcher =
  | boolean
  | Date
  | Date[]
  | DateRange
  | { before: Date }
  | { after: Date }
  | { before: Date; after: Date }
  | { dayOfWeek: number | number[] }
  | ((date: Date) => boolean);

type SingleProps = {
  mode?: "single";
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
};

type MultipleProps = {
  mode: "multiple";
  selected?: Date[];
  onSelect?: (dates: Date[] | undefined) => void;
};

type RangeProps = {
  mode: "range";
  selected?: DateRange;
  onSelect?: (range: DateRange | undefined) => void;
};

type CaptionLayout = "label" | "dropdown" | "dropdown-months" | "dropdown-years";

export type CalendarProps = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "dir" | "onSelect"
> &
  VariantProps<typeof calendarVariants> & {
    /** `"label"` shows the month's name; the others show 8-bit selects. */
    captionLayout?: CaptionLayout;
    defaultMonth?: Date;
    /** Dates that can't be picked, or `true` for the whole calendar. */
    disabled?: Matcher | Matcher[];
    /** The last month that can be shown. */
    endMonth?: Date;
    /** In range mode, a range can't hold a disabled date. */
    excludeDisabled?: boolean;
    fixedWeeks?: boolean;
    month?: Date;
    numberOfMonths?: number;
    onMonthChange?: (month: Date) => void;
    /** Previous and Next turn every month shown. */
    pagedNavigation?: boolean;
    readOnly?: boolean;
    /** In single mode, a second press on the selected date keeps it. */
    required?: boolean;
    showOutsideDays?: boolean;
    /** The first month that can be shown. */
    startMonth?: Date;
    timeZone?: string;
    today?: Date;
    weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  } & (SingleProps | MultipleProps | RangeProps);

const pad = (value: number) => String(value).padStart(2, "0");

export const toISODate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const toISOMonth = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

export const fromISODate = (iso: string) => {
  const [year, month, day = 1] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const lastOfMonth = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth() + 1, 0);

const DAYS_IN_A_WEEK = 7;

function toDateMatcher(matcher: Exclude<Matcher, boolean>): DateMatcher {
  if (matcher instanceof Date) {
    return toISODate(matcher);
  }
  if (Array.isArray(matcher)) {
    const dates = new Set(matcher.map(toISODate));
    return (iso) => dates.has(iso);
  }
  if (typeof matcher === "function") {
    return (iso) => matcher(fromISODate(iso));
  }
  if ("dayOfWeek" in matcher) {
    const days = [matcher.dayOfWeek].flat();
    return { weekday: days.filter((day) => day < DAYS_IN_A_WEEK) };
  }
  if ("from" in matcher) {
    if (!matcher.from) {
      return () => false;
    }
    return {
      from: toISODate(matcher.from),
      to: toISODate(matcher.to ?? matcher.from),
    };
  }
  if ("before" in matcher && "after" in matcher) {
    const before = toISODate(matcher.before);
    const after = toISODate(matcher.after);
    // Like react-day-picker: between them when `after` comes first, else
    // outside them.
    return after < before
      ? (iso) => iso > after && iso < before
      : (iso) => iso > after || iso < before;
  }
  if ("before" in matcher) {
    return { before: toISODate(matcher.before) };
  }
  return { after: toISODate(matcher.after) };
}

function toUnavailable(disabled: CalendarProps["disabled"]) {
  if (disabled === undefined || typeof disabled === "boolean") {
    return;
  }
  const matchers = Array.isArray(disabled) ? disabled : [disabled];
  // A bare list of dates is one matcher, as react-day-picker reads it.
  if (matchers.every((matcher) => matcher instanceof Date)) {
    return toDateMatcher(matchers as Date[]);
  }
  return matchers
    .filter((matcher): matcher is Exclude<Matcher, boolean> => {
      return typeof matcher !== "boolean";
    })
    .map(toDateMatcher);
}

function toCalendarValue(
  mode: CalendarMode,
  selected: Date | Date[] | DateRange | undefined
): CalendarValue {
  if (!selected) {
    return mode === "multiple" ? [] : null;
  }
  if (mode === "multiple") {
    return Array.isArray(selected) ? selected.map(toISODate).sort() : [];
  }
  if (mode === "range") {
    if (selected instanceof Date || Array.isArray(selected) || !selected.from) {
      return null;
    }
    return [toISODate(selected.from), toISODate(selected.to ?? selected.from)];
  }
  return selected instanceof Date ? toISODate(selected) : null;
}

function selectedFrom(mode: CalendarMode, value: CalendarValue) {
  if (mode === "multiple") {
    return Array.isArray(value) ? value.map(fromISODate) : undefined;
  }
  if (mode === "range") {
    if (!Array.isArray(value) || value.length < 2) {
      return;
    }
    return { from: fromISODate(value[0]), to: fromISODate(value[1]) };
  }
  return typeof value === "string" ? fromISODate(value) : undefined;
}

const MONTH_LABELS = Array.from({ length: 12 }, (_, index) =>
  new Date(2000, index, 1).toLocaleString("en-US", { month: "short" })
);

const YEARS_BACK = 100;

const monthLabel = (month: string, offset: number) => {
  const [year, monthOfYear] = month.split("-").map(Number);
  return new Date(year, monthOfYear - 1 + offset, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const navButtonClass =
  "flex size-7 items-center justify-center border-2 border-foreground bg-transparent p-0 hover:opacity-50 dark:border-ring";

const dayCellClass = ({
  disabled,
  outside,
  rangeEnd,
  rangeStart,
  selected,
  today,
  unavailable,
}: CalendarDayState) =>
  cn(
    "group/day relative h-full w-full select-none p-0 text-center outline-none [&:first-child[data-selected]>span]:rounded-l-md [&:last-child[data-selected]>span]:rounded-r-md",
    rangeStart && "rounded-l-md bg-accent",
    rangeEnd && "rounded-r-md bg-accent",
    today && "rounded-md bg-accent text-accent-foreground",
    today && selected && "rounded-none",
    outside && "text-muted-foreground",
    (disabled || unavailable) && "text-muted-foreground opacity-50"
  );

const dayButtonClass =
  "flex aspect-square size-auto h-10 w-full min-w-(--cell-size) shrink-0 flex-col items-center justify-center gap-1 whitespace-nowrap rounded-md font-normal text-sm leading-none outline-none transition-all hover:bg-accent hover:text-accent-foreground group-focus-visible/day:relative group-focus-visible/day:z-10 group-focus-visible/day:border-ring group-focus-visible/day:ring-[3px] group-focus-visible/day:ring-ring/50 data-[range-end=true]:rounded-md data-[range-middle=true]:rounded-none data-[range-start=true]:rounded-md data-[range-end=true]:rounded-r-md data-[range-start=true]:rounded-l-md data-[range-end=true]:bg-primary data-[range-middle=true]:bg-accent data-[range-start=true]:bg-primary data-[selected-single=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:text-accent-foreground data-[range-start=true]:text-primary-foreground data-[selected-single=true]:text-primary-foreground dark:hover:bg-accent/50 dark:hover:text-accent-foreground";

function DayButton({ state }: { state: CalendarDayState }) {
  const isRange = state.rangeStart || state.rangeEnd || state.inRange;
  return (
    <span
      className={dayButtonClass}
      data-range-end={state.rangeEnd}
      data-range-middle={state.inRange && !state.rangeStart && !state.rangeEnd}
      data-range-start={state.rangeStart}
      data-selected-single={state.selected && !isRange}
    >
      {state.label}
    </span>
  );
}

function ChevronLeft() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.25"
      viewBox="0 0 256 256"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 128 136)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 144 152)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 160 72)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 160 168)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 112 120)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 128 104)" width="14" />
      <rect height="14" rx="1" transform="matrix(-1 0 0 1 144 88)" width="14" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 shrink-0"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.25"
      viewBox="0 0 256 256"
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
}

interface CaptionSelectProps {
  label: string;
  onValueChange: (value: string) => void;
  options: { label: string; value: string }[];
  value: string;
}

function CaptionSelect({
  label,
  onValueChange,
  options,
  value,
}: CaptionSelectProps) {
  return (
    <div className="flex flex-col gap-3 text-xs">
      <Select onValueChange={onValueChange} value={value}>
        <SelectTrigger aria-label={label} className="w-full bg-background">
          <SelectValue placeholder="Dropdown" />
        </SelectTrigger>
        <SelectContent align="center">
          {options.map((option) => (
            <SelectItem
              key={option.value}
              label={option.label}
              value={option.value}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface CaptionDropdownsProps {
  endMonth?: Date;
  layout: Exclude<CaptionLayout, "label">;
  month: string;
  onMonthChange: (month: string) => void;
  startMonth?: Date;
}

function CaptionDropdowns({
  endMonth,
  layout,
  month,
  onMonthChange,
  startMonth,
}: CaptionDropdownsProps) {
  const [year, monthOfYear] = month.split("-");
  const shownYear = Number(year);
  const thisYear = new Date().getFullYear();
  // Like react-day-picker: a hundred years back to this one, unless bounded.
  const firstYear = Math.min(
    startMonth?.getFullYear() ?? thisYear - YEARS_BACK,
    shownYear
  );
  const lastYear = Math.max(endMonth?.getFullYear() ?? thisYear, shownYear);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
    const value = String(firstYear + index);
    return { label: value, value };
  });
  const months = MONTH_LABELS.map((label, index) => ({
    label,
    value: pad(index + 1),
  }));

  return (
    <div className="flex h-(--cell-size) w-full items-center justify-center gap-1.5 font-medium text-sm">
      {layout === "dropdown-years" ? null : (
        <CaptionSelect
          label="Month"
          onValueChange={(next) => onMonthChange(`${year}-${next}`)}
          options={months}
          value={monthOfYear}
        />
      )}
      {layout === "dropdown-months" ? null : (
        <CaptionSelect
          label="Year"
          onValueChange={(next) => onMonthChange(`${next}-${monthOfYear}`)}
          options={years}
          value={year}
        />
      )}
      <CalendarHeading className="sr-only" />
    </div>
  );
}

export interface CalendarMonthsProps {
  captionLayout?: CaptionLayout;
  endMonth?: Date;
  /** The first month shown, like `"2026-10"`, for the selects and captions. */
  month?: string;
  months?: number;
  /** Shows a month the caption selects picked. */
  onMonthSelect?: (month: string) => void;
  startMonth?: Date;
}

/**
 * The 8-bit nav, captions and grids, for any UI SDK calendar root: a
 * `Calendar` or a Date Picker's popup.
 */
export function CalendarMonths({
  captionLayout = "label",
  endMonth,
  month,
  months = 1,
  onMonthSelect,
  startMonth,
}: CalendarMonthsProps) {
  const offsets = Array.from({ length: months }, (_, offset) => offset);
  const hasDropdowns = captionLayout !== "label" && month !== undefined;

  return (
    <div className="relative flex flex-col gap-4 md:flex-row">
      <div className="absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1">
        <CalendarPrevious className={navButtonClass}>
          <ChevronLeft />
        </CalendarPrevious>
        <CalendarNext className={navButtonClass}>
          <ChevronRight />
        </CalendarNext>
      </div>
      {offsets.map((offset) => (
        <div className="flex w-full flex-col gap-4" key={offset}>
          <div className="flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)">
            {hasDropdowns && offset === 0 ? (
              <CaptionDropdowns
                endMonth={endMonth}
                layout={captionLayout}
                month={month}
                onMonthChange={(next) => onMonthSelect?.(next)}
                startMonth={startMonth}
              />
            ) : null}
            {!hasDropdowns && months === 1 ? (
              <CalendarHeading className="font-medium text-xs" />
            ) : null}
            {!hasDropdowns && months > 1 && month ? (
              <span aria-hidden="true" className="font-medium text-xs">
                {monthLabel(month, offset)}
              </span>
            ) : null}
          </div>
          <CalendarGrid className="w-full border-collapse" offset={offset}>
            <CalendarWeekdays className="[&>tr]:flex">
              {(index) => (
                <CalendarWeekday
                  className="flex-1 select-none rounded-md font-normal text-[0.8rem] text-muted-foreground"
                  index={index}
                />
              )}
            </CalendarWeekdays>
            <CalendarWeeks className="[&>tr>td]:w-full [&>tr]:mt-2 [&>tr]:flex [&>tr]:w-full">
              {(cell) => (
                <CalendarDay className={dayCellClass} value={cell.date}>
                  {(day) => <DayButton state={day} />}
                </CalendarDay>
              )}
            </CalendarWeeks>
          </CalendarGrid>
        </div>
      ))}
      {!hasDropdowns && months > 1 ? (
        <CalendarHeading className="sr-only" />
      ) : null}
    </div>
  );
}

/**
 * A UI SDK calendar with react-day-picker's props: `mode`, `selected` and
 * `onSelect` take `Date`s, and `disabled` takes its matchers. Agents pick with
 * `setValue` (ISO dates) and turn months with `setMonth`, `previous` and `next`.
 */
function Calendar(props: CalendarProps) {
  const {
    captionLayout = "label",
    className,
    defaultMonth,
    disabled,
    endMonth,
    excludeDisabled,
    fixedWeeks,
    font,
    mode = "single",
    month,
    numberOfMonths = 1,
    onMonthChange,
    onSelect,
    pagedNavigation,
    readOnly,
    required,
    selected,
    showOutsideDays = true,
    startMonth,
    timeZone,
    today,
    weekStartsOn,
    // react-day-picker's focus on mount: the grid keeps one tab stop instead.
    autoFocus: _autoFocus,
    ...rest
  } = props;
  const [controller] = useState(() => createCalendarController());
  const isControlled = "selected" in props;
  const months = Math.max(1, Math.floor(numberOfMonths));

  return (
    <div
      className={cn(
        "relative w-max border-foreground border-y-6 bg-popover dark:border-ring",
        className
      )}
    >
      <UiCalendar
        {...rest}
        // react-day-picker lets a range span disabled dates unless told not to.
        allowUnavailable={mode === "range" ? !excludeDisabled : undefined}
        className={cn(
          "group/calendar w-fit bg-background p-3 [--cell-size:--spacing(8)] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent",
          calendarVariants({ font }),
          className
        )}
        controller={controller}
        defaultMonth={defaultMonth ? toISOMonth(defaultMonth) : undefined}
        deselectable={mode === "single" && !required}
        disabled={disabled === true}
        fixedWeeks={fixedWeeks}
        locale="en-US"
        max={endMonth ? toISODate(lastOfMonth(endMonth)) : undefined}
        min={
          startMonth
            ? toISODate(
                new Date(startMonth.getFullYear(), startMonth.getMonth(), 1)
              )
            : undefined
        }
        mode={mode}
        month={month ? toISOMonth(month) : undefined}
        months={months}
        onMonthChange={(next) => onMonthChange?.(fromISODate(next))}
        onValueChange={(next) => {
          // The union's onSelect takes the shape of its own mode.
          (onSelect as ((value: unknown) => void) | undefined)?.(
            selectedFrom(mode, next)
          );
        }}
        pageBy={pagedNavigation ? "page" : "month"}
        readOnly={readOnly}
        showOutsideDays={showOutsideDays}
        timeZone={timeZone}
        today={today ? toISODate(today) : undefined}
        unavailable={toUnavailable(disabled)}
        value={isControlled ? toCalendarValue(mode, selected) : undefined}
        weekdayFormat="two-letter"
        weekStartsOn={weekStartsOn}
      >
        {(state) => (
          <CalendarMonths
            captionLayout={captionLayout}
            endMonth={endMonth}
            month={state.month}
            months={months}
            onMonthSelect={(next) => controller.setMonth(next)}
            startMonth={startMonth}
          />
        )}
      </UiCalendar>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -mx-1.5 border-foreground border-x-6 dark:border-ring"
      />
    </div>
  );
}

export { Calendar };
