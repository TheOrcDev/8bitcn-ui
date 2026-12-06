import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const prefetch = vi.fn();
const linkProps = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ prefetch }),
}));
vi.mock("next/link", () => ({
  default: ({
    prefetch: prefetchProp,
    ...props
  }: Record<string, unknown> & { prefetch?: boolean }) => {
    linkProps({ prefetch: prefetchProp });
    return <a {...props} />;
  },
}));

import { IntentLink } from "./intent-link";

afterEach(() => {
  cleanup();
  prefetch.mockReset();
  linkProps.mockReset();
});

describe("IntentLink", () => {
  it("doesn't prefetch on sight", () => {
    render(<IntentLink href="/docs">Open Docs</IntentLink>);
    expect(linkProps).toHaveBeenCalledWith({ prefetch: false });
    expect(prefetch).not.toHaveBeenCalled();
  });

  it("prefetches on hover, focus and touch, and keeps the caller's handlers", () => {
    const onFocus = vi.fn();
    render(
      <IntentLink href="/docs" onFocus={onFocus}>
        Open Docs
      </IntentLink>
    );
    const link = screen.getByText("Open Docs");
    fireEvent.pointerEnter(link);
    fireEvent.focus(link);
    fireEvent.touchStart(link);
    expect(prefetch).toHaveBeenCalledTimes(3);
    expect(prefetch).toHaveBeenCalledWith("/docs");
    expect(onFocus).toHaveBeenCalledOnce();
  });
});
