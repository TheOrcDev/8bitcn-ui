import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

/**
 * Compat adapter: keeps the Radix-era props of the 8bit components working
 * now that they sit on @ui-sdk/react (decision Q3 A).
 *
 * - `asChild` maps to UI SDK's `render`.
 * - `onOpenChange(open)`, `onCheckedChange(checked)` and
 *   `onValueChange(value)` need no mapping: UI SDK calls them with the same
 *   first argument and an extra `details` object.
 * - Radix slider values (`number[]`) map to UI SDK's `number` for one thumb.
 */

/**
 * Radix `asChild` → UI SDK `render`. The only child becomes the element the
 * part renders (its props merge with the part's), and that child's own
 * children become the part's children.
 *
 * Pass the caller's own `render` as the third argument and always hand the
 * returned `render` to the part: a caller's `render` (UI SDK style) wins over
 * `asChild`, even where `asChild` defaults to `true`, so the two styles never
 * cancel each other out. With `asChild` and no single element child (plain
 * text, several children), the children render inside the part's own element
 * instead of throwing.
 */
export function asChildProps<Render = ReactElement>(
  asChild: boolean | undefined,
  children: ReactNode,
  render?: Render
): { children: ReactNode; render?: Render | ReactElement } {
  if (render !== undefined) {
    return { children, render };
  }
  if (!asChild) {
    return { children };
  }
  if (!isValidElement<{ children?: ReactNode }>(children)) {
    return { children };
  }
  return {
    render: cloneElement(children, { children: undefined }),
    children: children.props.children,
  };
}

export type SliderValue = number | number[];

/** Radix sliders take `[75]`; a one-thumb UI SDK slider takes `75`. */
export function toSliderValue(
  value: SliderValue | undefined
): SliderValue | undefined {
  if (Array.isArray(value) && value.length === 1) {
    return value[0];
  }
  return value;
}

/** Hands a UI SDK value back in the shape the caller used (array or number). */
export function fromSliderValue(
  value: SliderValue,
  asArray: boolean
): SliderValue {
  if (asArray && !Array.isArray(value)) {
    return [value];
  }
  return value;
}
