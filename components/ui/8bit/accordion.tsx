"use client";

/**
 * 8bitcn accordion. Usage (the install printed it too):
 *
 * import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/8bit/accordion";
 *
 * <Accordion type="single" collapsible value={open} onValueChange={setOpen}>
 *   <AccordionItem value="rules">
 *     <AccordionTrigger>Game rules</AccordionTrigger>
 *     <AccordionContent>Three lives, no continues.</AccordionContent>
 *   </AccordionItem>
 * </Accordion>
 *
 * - type="single": value/onValueChange(value: string), "" when all are closed; collapsible (lets the open item close) defaults to false. type="multiple": string[]. defaultValue and disabled work too.
 * - Without type it is UI SDK style: values are string[], set multiple. A closed AccordionContent unmounts unless keepMounted (or forceMount).
 * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/accordion)
 */

import {
  AccordionHeader as UiAccordionHeader,
  AccordionItem as UiAccordionItem,
  AccordionPanel as UiAccordionPanel,
  AccordionTrigger as UiAccordionTrigger,
  Accordion as UiAccordion,
} from "@ui-sdk/react/accordion";
import { ChevronDown } from "lucide-react";
import type * as React from "react";

import { asChildProps } from "@/components/ui/8bit/lib/compat";
import { cn } from "@/lib/utils";

import "@/components/ui/8bit/styles/retro.css";

type UiAccordionProps = React.ComponentProps<typeof UiAccordion<string>>;

type AccordionBaseProps = Omit<
  UiAccordionProps,
  "className" | "defaultValue" | "multiple" | "onValueChange" | "value"
> & {
  className?: string;
  /** Radix-era: arrow keys moved between triggers. UI SDK follows the APG, which dropped them. */
  orientation?: "horizontal" | "vertical";
};

/** Radix-era `type="single"`: one item at a time, value is a string. */
interface AccordionSingleProps extends AccordionBaseProps {
  type: "single";
  /** Radix-era: whether the open item can close. UI SDK's default is `true`; Radix's was `false`. */
  collapsible?: boolean;
  defaultValue?: string;
  onValueChange?: (value: string, details?: unknown) => void;
  value?: string;
}

/** Radix-era `type="multiple"`: several items at a time, value is a list. */
interface AccordionMultipleProps extends AccordionBaseProps {
  type: "multiple";
  defaultValue?: string[];
  onValueChange?: (value: string[], details?: unknown) => void;
  value?: string[];
}

/** UI SDK style: no `type`; set `multiple`, values are always lists. */
interface AccordionListProps extends AccordionBaseProps {
  type?: undefined;
  defaultValue?: string[];
  multiple?: boolean;
  onValueChange?: (value: string[], details?: unknown) => void;
  value?: string[];
}

export type BitAccordionProps =
  | AccordionSingleProps
  | AccordionMultipleProps
  | AccordionListProps;

const toList = (value: string | string[] | undefined) => {
  if (value === undefined) {
    return;
  }
  if (Array.isArray(value)) {
    return value;
  }
  return value === "" ? [] : [value];
};

/**
 * `type="single" | "multiple"`, `collapsible`, `value`, `defaultValue`,
 * `onValueChange` and `disabled` work as with Radix: a single accordion still
 * reports a string (`""` when every item is closed).
 */
function Accordion(props: BitAccordionProps) {
  const {
    collapsible,
    defaultValue,
    onValueChange,
    orientation: _orientation,
    type,
    value,
    ...rest
  } = props as Omit<AccordionSingleProps, "type"> & {
    type?: BitAccordionProps["type"];
  };
  const single = type === "single";
  const multiple =
    type === "multiple" || (props as AccordionListProps).multiple === true;
  const { multiple: _multiple, ...uiRest } = rest as AccordionBaseProps & {
    multiple?: boolean;
  };

  const handleValueChange = onValueChange
    ? (next: string[], details: unknown) => {
        if (single) {
          onValueChange(next[0] ?? "", details);
          return;
        }
        (onValueChange as unknown as AccordionListProps["onValueChange"])?.(
          next,
          details
        );
      }
    : undefined;

  return (
    <UiAccordion<string>
      {...(uiRest as UiAccordionProps)}
      collapsible={single ? (collapsible ?? false) : collapsible}
      defaultValue={toList(defaultValue)}
      multiple={multiple}
      onValueChange={handleValueChange as UiAccordionProps["onValueChange"]}
      value={toList(value)}
    />
  );
}

type UiItemProps = React.ComponentProps<typeof UiAccordionItem>;

export interface BitAccordionItemProps
  extends Omit<UiItemProps, "className" | "value"> {
  /** Radix-era: render the only child as the item. */
  asChild?: boolean;
  className?: string;
  value: string;
}

function AccordionItem({
  asChild,
  render: renderProp,
  children,
  className,
  ...props
}: BitAccordionItemProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiAccordionItem
      className={cn(
        "border-b",
        "border-dashed border-b-4 border-foreground dark:border-ring relative",
        className
      )}
      data-slot="accordion-item"
      render={render}
      {...props}
    >
      {content}
    </UiAccordionItem>
  );
}

type UiTriggerProps = React.ComponentProps<typeof UiAccordionTrigger>;

export interface BitAccordionTriggerProps
  extends Omit<UiTriggerProps, "className"> {
  /** Radix-era: render the only child as the trigger. */
  asChild?: boolean;
  className?: string;
  font?: "normal" | "retro";
}

function AccordionTrigger({
  asChild,
  render: renderProp,
  className,
  children,
  font,
  ...props
}: BitAccordionTriggerProps) {
  const { render, children: content } = asChildProps(
    asChild,
    children as React.ReactNode,
    renderProp
  );
  return (
    <UiAccordionHeader className="m-0 flex">
      <UiAccordionTrigger
        className={cn(
          "flex flex-1 items-center justify-between py-4 text-sm font-medium transition-all hover:underline text-left data-open:[&>svg]:rotate-180",
          font !== "normal" && "retro",
          className
        )}
        render={render}
        {...props}
      >
        {content}
        <ChevronDown
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200"
        />
      </UiAccordionTrigger>
    </UiAccordionHeader>
  );
}

type UiPanelProps = React.ComponentProps<typeof UiAccordionPanel>;

export interface BitAccordionContentProps
  extends Omit<UiPanelProps, "children" | "className"> {
  children?: React.ReactNode;
  className?: string;
  font?: "normal" | "retro";
  /** Radix-era: keep the closed content in the page. UI SDK calls it `keepMounted`. */
  forceMount?: boolean;
}

function AccordionContent({
  className,
  children,
  font,
  forceMount,
  keepMounted,
  ...props
}: BitAccordionContentProps) {
  return (
    <div className="relative">
      <UiAccordionPanel
        className="h-(--accordion-panel-height) overflow-hidden text-sm transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0"
        keepMounted={keepMounted ?? forceMount}
        {...props}
      >
        <div
          className={cn(
            "pb-4 pt-0",
            "overflow-hidden text-sm",
            font !== "normal" && "retro",
            className
          )}
        >
          <div className="pb-4 pt-0 relative z-10 p-1">{children}</div>
        </div>
      </UiAccordionPanel>
    </div>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
