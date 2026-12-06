"use client";

/**
 * 8bitcn command. Usage (the install printed it too):
 *
 * import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/8bit/command";
 *
 * <CommandDialog open={open} onOpenChange={setOpen}>
 *   <CommandInput placeholder="Search..." />
 *   <CommandList>
 *     <CommandEmpty>No results.</CommandEmpty>
 *     <CommandGroup heading="Go to">
 *       <CommandItem onSelect={() => go("Quests")}>Quests</CommandItem>
 *     </CommandGroup>
 *   </CommandList>
 * </CommandDialog>
 *
 * Also exports: Command, CommandShortcut, CommandSeparator.
 * - CommandInput filters the items as you type. CommandItem onSelect(value) gets its value (its text when it has none).
 * - Use <Command> instead of <CommandDialog> for an inline list. Open the dialog yourself for a shortcut: a keydown listener for Ctrl/Cmd+K that calls setOpen(true).
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/command)
 */

import {
  CommandEmpty as UiCommandEmpty,
  CommandGroupLabel as UiCommandGroupLabel,
  CommandGroup as UiCommandGroup,
  CommandInput as UiCommandInput,
  CommandItem as UiCommandItem,
  CommandList as UiCommandList,
  Command as UiCommand,
  CommandSeparator as UiCommandSeparator,
} from "@ui-sdk/react/command";
import {
  DialogBackdrop as UiDialogBackdrop,
  DialogClose as UiDialogClose,
  DialogContent as UiDialogContent,
  DialogDescription as UiDialogDescription,
  Dialog as UiDialog,
  DialogTitle as UiDialogTitle,
} from "@ui-sdk/react/dialog";
import {
  Children,
  type ComponentProps,
  createContext,
  type ReactNode,
  type RefObject,
  use,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { Separator } from "@/components/ui/8bit/separator";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type WithClassName<T> = Omit<T, "children" | "className"> & {
  children?: ReactNode;
  className?: string;
};

interface InputControl {
  onValueChange?: (search: string) => void;
}

/**
 * cmdk controlled the search on its Input; UI SDK controls it on Command as
 * `query`. CommandInput hands its `value` and `onValueChange` up through this.
 */
const InputControlContext = createContext<{
  control: RefObject<InputControl>;
  setValue: (value: string | undefined) => void;
}>({
  control: { current: {} },
  setValue: () => {
    // No Command around: nothing to control.
  },
});

/** Text of plain-text children, which cmdk used as the value when none was given. */
function textValue(children: ReactNode) {
  return Children.toArray(children)
    .filter((child) => typeof child === "string" || typeof child === "number")
    .join("")
    .trim();
}

type CmdkFilter = (value: string, search: string, keywords?: string[]) => number;

type CommandProps = Omit<
  WithClassName<ComponentProps<typeof UiCommand>>,
  "filter"
> & {
  /**
   * A cmdk scoring function, `(value, search, keywords) => number` (0 hides),
   * or one of UI SDK's modes: `"fuzzy"`, `"contains"`, `"startsWith"`, `false`.
   */
  filter?: "fuzzy" | "contains" | "startsWith" | false | CmdkFilter;
  /** cmdk-era: `false` keeps every item, as UI SDK's `filter={false}`. */
  shouldFilter?: boolean;
  /** cmdk-era: names the search field, as its `aria-label`. */
  label?: string;
  /** cmdk-only, dropped. */
  vimBindings?: boolean;
  /** cmdk-only, dropped. */
  disablePointerSelection?: boolean;
};

const LabelContext = createContext<string | undefined>(undefined);

/**
 * `value`, `defaultValue`, `onValueChange` and `loop` work as with cmdk. The
 * first item is highlighted, as cmdk's was.
 */
function Command({
  autoHighlight = true,
  className,
  defaultValue,
  disablePointerSelection: _disablePointerSelection,
  filter,
  label,
  onQueryChange,
  query,
  shouldFilter,
  vimBindings: _vimBindings,
  ...props
}: CommandProps) {
  const control = useRef<InputControl>({});
  const [inputValue, setInputValue] = useState<string | undefined>(undefined);
  const inputContext = { control, setValue: setInputValue };

  let uiFilter: ComponentProps<typeof UiCommand>["filter"];
  if (shouldFilter === false) {
    uiFilter = false;
  } else if (typeof filter === "function") {
    uiFilter = (item, search) =>
      filter(String(item.value), search, item.keywords);
  } else {
    uiFilter = filter;
  }

  return (
    <div className={cn("relative !p-0", className)}>
      <InputControlContext.Provider value={inputContext}>
        <LabelContext.Provider value={label}>
          <UiCommand
            autoHighlight={autoHighlight}
            className={cn(
              "bg-popover text-popover-foreground flex h-full !w-full flex-col overflow-hidden rounded-md",
              "retro",
              className
            )}
            // cmdk's `""` meant no item in particular.
            defaultValue={defaultValue === "" ? undefined : defaultValue}
            filter={uiFilter}
            onQueryChange={(next, details) => {
              onQueryChange?.(next, details);
              control.current.onValueChange?.(next);
            }}
            query={query ?? inputValue}
            {...props}
          />
        </LabelContext.Provider>
      </InputControlContext.Provider>

      <div className="absolute -top-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -top-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -bottom-1.5 w-1/2 left-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute -bottom-1.5 w-1/2 right-1.5 h-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-0 left-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-0 right-0 size-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-1.5 -left-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute top-1.5 -right-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-1.5 -left-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
      <div className="absolute bottom-1.5 -right-1.5 h-1/2 w-1.5 bg-foreground dark:bg-ring" />
    </div>
  );
}

const CLOSE_SQUARES = [
  [120, 152],
  [104, 168],
  [184, 184],
  [88, 184],
  [168, 104],
  [184, 88],
  [200, 72],
  [200, 200],
  [152, 120],
  [152, 152],
  [136, 136],
  [120, 120],
  [168, 168],
  [88, 88],
  [72, 72],
  [72, 200],
  [104, 104],
] as const;

/** A command palette in a dialog. `open`, `defaultOpen` and `onOpenChange(open)` work as with Radix. */
function CommandDialog({
  title = "Command Palette",
  description = "Search for a command to run...",
  children,
  ...props
}: ComponentProps<typeof UiDialog> & {
  title?: string;
  description?: string;
}) {
  return (
    <UiDialog {...props}>
      <UiDialogBackdrop className="fixed inset-0 z-50 bg-black/80 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
      <UiDialogContent className="fixed top-[50%] left-[50%] z-50 m-0 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 overflow-hidden border bg-background p-0 shadow-lg transition-[opacity,scale] duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:rounded-lg">
        <div className="sr-only">
          <UiDialogTitle>{title}</UiDialogTitle>
          <UiDialogDescription>{description}</UiDialogDescription>
        </div>
        <Command className="**:data-[slot=command-group-label]:text-muted-foreground **:data-[slot=command-input-wrapper]:h-12 **:data-[slot=command-group-label]:px-2 **:data-[slot=command-group-label]:font-medium **:data-[slot=command-group]:px-2 [&_[data-slot=command-group]:not([hidden])_~[data-slot=command-group]]:pt-0 [&_[data-slot=command-input-wrapper]_svg]:h-5 [&_[data-slot=command-input-wrapper]_svg]:w-5 **:data-[slot=command-input]:h-12 **:data-[slot=command-item]:px-2 **:data-[slot=command-item]:py-3 [&_[data-slot=command-item]_svg]:h-5 [&_[data-slot=command-item]_svg]:w-5">
          {children}
        </Command>
        <UiDialogClose
          aria-label="Close"
          className="absolute top-4 right-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none"
        >
          <svg
            aria-hidden="true"
            className="h-9 w-9"
            fill="currentColor"
            height={50}
            stroke="currentColor"
            strokeWidth={0.25}
            viewBox="0 0 256 256"
            width={50}
            xmlns="http://www.w3.org/2000/svg"
          >
            {CLOSE_SQUARES.map(([x, y]) => (
              <rect
                height={14}
                key={`${x}-${y}`}
                rx={1}
                transform={`matrix(0 -1 -1 0 ${x} ${y})`}
                width={14}
              />
            ))}
          </svg>
        </UiDialogClose>
      </UiDialogContent>
    </UiDialog>
  );
}

const SEARCH_SQUARES = [
  [88, 56],
  [72, 72],
  [56, 88],
  [56, 104],
  [56, 120],
  [72, 136],
  [88, 152],
  [104, 152],
  [120, 152],
  [136, 136],
  [152, 120],
  [152, 104],
  [152, 88],
  [136, 72],
  [120, 56],
  [104, 56],
  [152, 152],
  [168, 168],
  [184, 184],
] as const;

type CommandInputProps = Omit<
  ComponentProps<typeof UiCommandInput>,
  "className" | "value" | "onChange"
> & {
  className?: string;
  /** cmdk-era: the search text. Controls Command's `query`. */
  value?: string;
  /** cmdk-era: runs with the search text as it changes. */
  onValueChange?: (search: string) => void;
};

function CommandInput({
  "aria-label": ariaLabel,
  className,
  onValueChange,
  value,
  ...props
}: CommandInputProps) {
  const { control, setValue } = use(InputControlContext);
  const label = use(LabelContext);

  useLayoutEffect(() => {
    control.current.onValueChange = onValueChange;
  });
  useLayoutEffect(() => {
    setValue(value);
    return () => setValue(undefined);
  }, [setValue, value]);

  return (
    <div
      className="flex h-10 items-center gap-2 border-b px-3"
      data-slot="command-input-wrapper"
    >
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
        {SEARCH_SQUARES.map(([x, y]) => (
          <rect height="14" key={`${x}-${y}`} rx="1" width="14" x={x} y={y} />
        ))}
      </svg>
      <UiCommandInput
        aria-label={ariaLabel ?? label ?? props.placeholder}
        className={cn(
          "placeholder:text-muted-foreground flex h-10 w-full rounded-md bg-transparent py-3 text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        {...props}
      />
    </div>
  );
}

function CommandList({
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiCommandList>>) {
  return (
    <UiCommandList
      className={cn(
        "max-h-[300px] scroll-py-1 overflow-x-hidden overflow-y-auto",
        "max-h-[320px]",
        "retro",
        className
      )}
      {...props}
    />
  );
}

/**
 * Shows while nothing matches. It stays in the page, empty, as a live region,
 * so its padding only applies while it has something to say.
 */
function CommandEmpty({
  className,
  ...props
}: WithClassName<ComponentProps<typeof UiCommandEmpty>>) {
  return (
    <UiCommandEmpty
      className={cn("text-center text-sm data-empty:py-6", className)}
      {...props}
    />
  );
}

function CommandGroup({
  className,
  children,
  heading,
  forceMount: _forceMount,
  value: _value,
  ...props
}: WithClassName<ComponentProps<typeof UiCommandGroup>> & {
  /** cmdk-era: the group's visible name. */
  heading?: ReactNode;
  /** cmdk-only, dropped. */
  forceMount?: boolean;
  /** cmdk-only, dropped. */
  value?: string;
}) {
  return (
    <UiCommandGroup
      className={cn("text-foreground overflow-hidden p-1", "retro", className)}
      {...props}
    >
      {heading ? (
        <UiCommandGroupLabel className="text-muted-foreground px-2 py-1.5 text-xs font-medium">
          {heading}
        </UiCommandGroupLabel>
      ) : null}
      {children}
    </UiCommandGroup>
  );
}

function CommandSeparator({
  className,
  alwaysRender: _alwaysRender,
  ...props
}: WithClassName<ComponentProps<typeof UiCommandSeparator>> & {
  /** cmdk-only, dropped: UI SDK hides a separator with nothing to separate. */
  alwaysRender?: boolean;
}) {
  return (
    <UiCommandSeparator
      className={cn("bg-border -mx-1 h-px shrink-0", "retro", className)}
      {...props}
    >
      <Separator />
    </UiCommandSeparator>
  );
}

type CommandItemProps = Omit<
  WithClassName<ComponentProps<typeof UiCommandItem>>,
  "onSelect"
> & {
  /** cmdk-era: runs with the item's value when it's chosen. */
  onSelect?: (value: string) => void;
  /** cmdk-only, dropped. */
  forceMount?: boolean;
};

function CommandItem({
  className,
  children,
  forceMount: _forceMount,
  onSelect,
  value,
  ...props
}: CommandItemProps) {
  // cmdk named an item by its text when it had no value.
  const itemValue = value ?? (textValue(children) || undefined);
  return (
    <UiCommandItem
      className={cn(
        "data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg:not([class*='text-'])]:text-muted-foreground relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "rounded-none border-dashed border-y-3 border-ring/0 hover:border-foreground dark:hover:border-ring",
        className
      )}
      onSelect={onSelect && (() => onSelect(itemValue ?? ""))}
      value={itemValue}
      {...props}
    >
      {children}
    </UiCommandItem>
  );
}

function CommandShortcut({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "text-muted-foreground ml-auto text-xs tracking-widest",
        "retro",
        className
      )}
      data-slot="command-shortcut"
      {...props}
    />
  );
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};
