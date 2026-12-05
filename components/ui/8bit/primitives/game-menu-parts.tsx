"use client";

/**
 * React parts for the game-menu primitive (and other choice primitives made
 * with `defineChoicePrimitive`): `useChoice` creates the instance and
 * `ChoiceGroup` renders its root, the element that holds the entry buttons.
 */
import type { MouseEvent } from "react";
import {
  type PartProps,
  type PrimitiveHandle,
  usePart,
  usePrimitive,
} from "@ui-sdk/react/primitive";

import type {
  ChoiceOptions,
  ChoiceState,
  defineChoicePrimitive,
} from "@/components/ui/8bit/primitives/game-menu";

type ChoicePrimitive = ReturnType<typeof defineChoicePrimitive>;

export type ChoiceHandle = PrimitiveHandle<ChoicePrimitive>;

export interface UseChoiceOptions<Value extends string> extends ChoiceOptions {
  /** Called on every press of an entry, also of the one chosen last. */
  onSelect?: (value: Value) => void;
}

export interface UseChoiceResult<Value extends string> {
  handle: ChoiceHandle;
  /** An entry's click handler: chooses it and reports it through `onSelect`. */
  press: (value: Value) => (event: MouseEvent<HTMLElement>) => void;
}

/**
 * Creates a choice instance. `onSelect` hears every press and every agent
 * `setValue`; `onValueChange` (with `value`) hears only real changes.
 */
export function useChoice<Value extends string>(
  primitive: ChoicePrimitive,
  { onSelect, onValueChange, ...options }: UseChoiceOptions<Value>
): UseChoiceResult<Value> {
  const handle = usePrimitive(primitive, {
    ...options,
    onValueChange: (value, details) => {
      onValueChange?.(value, details);
      if (value !== null && !details.canceled) {
        onSelect?.(value as Value);
      }
    },
  });

  const press = (value: Value) => (event: MouseEvent<HTMLElement>) => {
    const changed = handle.api.pressItem(value, event.nativeEvent);
    // Pressing the entry chosen last changes nothing, but a menu still runs it.
    if (!changed && handle.state.value === value) {
      onSelect?.(value);
    }
  };

  return { handle, press };
}

export type ChoiceGroupProps = PartProps<"div", Pick<ChoiceState, "value">> & {
  handle: ChoiceHandle;
};

/** The choice's root: a named `group` around the entry buttons. */
export function ChoiceGroup({ handle, ...props }: ChoiceGroupProps) {
  return usePart(handle, "root", {}, props, "div");
}
