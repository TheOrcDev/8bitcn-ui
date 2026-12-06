"use client";

/**
 * 8bitcn switch. Usage (the install printed it too):
 *
 * import { Switch } from "@/components/ui/8bit/switch";
 * import { Label } from "@/components/ui/8bit/label";
 *
 * <Switch id="email-notifications" checked={on} onCheckedChange={setOn} />
 * <Label htmlFor="email-notifications">Email notifications</Label>
 *
 * - checked/defaultChecked/onCheckedChange(checked: boolean), disabled, name. Role switch.
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/switch)
 */

import { Switch as UiSwitch, SwitchThumb } from "@ui-sdk/react/switch";
import type * as React from "react";

import { cn } from "@/lib/utils";

type UiSwitchProps = React.ComponentProps<typeof UiSwitch>;

export interface BitSwitchProps
  extends Omit<UiSwitchProps, "className" | "onCheckedChange"> {
  className?: string;
  /** Radix-era signature still works: the extra `details` is optional. */
  onCheckedChange?: UiSwitchProps["onCheckedChange"];
}

function Switch({ className, ...props }: BitSwitchProps) {
  return (
    <UiSwitch
      className={cn(
        "relative peer data-checked:bg-primary data-unchecked:bg-input focus-visible:border-ring focus-visible:ring-ring/50 dark:data-unchecked:bg-input/80 inline-flex h-4 w-8 shrink-0 items-center border border-transparent shadow-xs transition-all outline-none border-none disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchThumb
        className={cn(
          "bg-primary data-checked:bg-primary-foreground dark:data-checked:bg-primary-foreground dark:data-unchecked:bg-foreground pointer-events-none block size-4 data-checked:border-l data-unchecked:border-r border-foreground dark:border-ring ring-0 transition-transform data-checked:translate-x-[calc(100%)] data-unchecked:translate-x-0"
        )}
      />

      <span
        aria-hidden="true"
        className="absolute inset-0 border-y-4 -my-1 border-foreground dark:border-ring pointer-events-none"
      />

      <span
        aria-hidden="true"
        className="absolute inset-0 border-x-4 -mx-1 border-foreground dark:border-ring pointer-events-none"
      />
    </UiSwitch>
  );
}

export { Switch };
