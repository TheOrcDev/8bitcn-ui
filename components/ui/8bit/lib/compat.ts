import {
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";

/**
 * Radix `asChild` → UI SDK `render`, so the Radix-era prop keeps working: the
 * only element child becomes the element the part renders (props merged), and
 * its children become the part's. A caller's own `render` wins over `asChild`.
 * Without a single element child, the children render inside the part.
 */
export function asChildProps<Render = ReactElement>(
  asChild: boolean | undefined,
  children: ReactNode,
  render?: Render
): { children: ReactNode; render?: Render | ReactElement } {
  if (render !== undefined) {
    return { children, render };
  }
  if (!(asChild && isValidElement<{ children?: ReactNode }>(children))) {
    return { children };
  }
  return {
    render: cloneElement(children, { children: undefined }),
    children: children.props.children,
  };
}
