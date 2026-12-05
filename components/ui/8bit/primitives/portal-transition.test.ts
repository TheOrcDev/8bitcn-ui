import type { OptionsOf } from "@ui-sdk/core";
import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import { portalTransition } from "@/components/ui/8bit/primitives/portal-transition";

const MARKUP = '<root aria-label="Fast travel"></root>';
const SHORT_TRIP_MS = 200;

const mounted: { unmount: () => void }[] = [];
function mountPortal(options: OptionsOf<typeof portalTransition>) {
  const view = mount(portalTransition, options, MARKUP);
  mounted.push(view);
  return view;
}

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("portal-transition", () => {
  test("starts idle as an enabled button", () => {
    const view = mountPortal({});
    expect(view.state.phase).toBe("idle");
    expect(view.root.getAttribute("role")).toBe("button");
    expect(view.root.getAttribute("data-phase")).toBe("idle");
    expect(view.root.hasAttribute("disabled")).toBe(false);
  });

  test("goes through transition to arrived and calls onEnter", async () => {
    let entered = 0;
    const view = mountPortal({
      duration: SHORT_TRIP_MS,
      onEnter: () => {
        entered += 1;
      },
    });
    view.api.enter();
    await view.settle();
    expect(view.state.phase).toBe("transition");
    expect(view.root.hasAttribute("disabled")).toBe(true);
    expect(() => view.api.enter()).toThrow("already open");

    await wait(SHORT_TRIP_MS * 2);
    await view.settle();
    expect(view.state.phase).toBe("arrived");
    expect(entered).toBe(1);
    expect(view.changes.map(({ value, reason }) => ({ value, reason }))).toEqual([
      { value: "transition", reason: "trigger-press" },
      { value: "arrived", reason: "timeout" },
    ]);
  });

  test("a press starts the trip", async () => {
    const view = mountPortal({ duration: SHORT_TRIP_MS });
    await view.click(view.root);
    await view.settle();
    expect(view.state.phase).toBe("transition");
  });

  test("renders the same attributes on the server", () => {
    const html = checkServer(portalTransition, { defaultPhase: "arrived" }, MARKUP);
    expect(html).toContain('data-phase="arrived"');
  });
});
