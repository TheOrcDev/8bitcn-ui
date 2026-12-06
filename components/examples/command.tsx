"use client";

import { useState } from "react";

import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/8bit/command";

const suggestionCommands = [
  {
    value: "Calendar",
    symbol: <span>Calendar</span>,
  },
  {
    value: "Search Emoji",
    symbol: <span>Search Emoji</span>,
  },
  {
    value: "Calculator",
    symbol: <span>Calculator</span>,
  },
];

const settingCommands = [
  {
    value: "Profile",
    symbol: <span>Profile</span>,
    shortcut: "⌘P",
  },
  {
    value: "Billing",
    symbol: <span>Billing</span>,
    shortcut: "⌘B",
  },
  {
    value: "Settings",
    symbol: <span>Settings</span>,
    shortcut: "⌘S",
  },
];

export function CommandExample() {
  const [lastRun, setLastRun] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-center gap-4">
      <Command defaultValue="" onAction={setLastRun}>
        <CommandInput placeholder="Type a command..." />
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandList>
          <CommandGroup heading="Suggestions">
            {suggestionCommands.map((command) => (
              <CommandItem key={command.value} value={command.value}>
                {command.symbol}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Settings">
            {settingCommands.map((command) => (
              <CommandItem key={command.value} value={command.value}>
                {command.symbol}
                <CommandShortcut>{command.shortcut}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
      <p aria-live="polite" className="text-muted-foreground text-xs">
        {lastRun ? `Ran ${lastRun}` : "Pick a command to run it"}
      </p>
    </div>
  );
}
