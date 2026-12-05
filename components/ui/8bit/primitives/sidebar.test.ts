import type { OptionsOf } from "@ui-sdk/core";
import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, test } from "vitest";

import { sidebar } from "@/components/ui/8bit/primitives/sidebar";

const MARKUP = `<root aria-label="Lore sidebar"><trigger>Toggle</trigger><item value="Ironfang">Ironfang</item><item value="Duskblade">Duskblade</item></root>`;

const mounted: { unmount: () => void }[] = [];
function mountSidebar(options: OptionsOf<typeof sidebar> = {}) {
  const view = mount(sidebar, options, MARKUP);
  mounted.push(view);
  return view;
}

afterEach(() => {
  for (const view of mounted.splice(0)) {
    view.unmount();
  }
});

describe("sidebar-nav", () => {
  test("starts expanded with no active entry", () => {
    const view = mountSidebar();
    expect(view.state).toMatchObject({ open: true, value: null });
    expect(view.part("root")?.getAttribute("data-state")).toBe("expanded");
    expect(view.part("trigger")?.getAttribute("aria-expanded")).toBe("true");
  });

  test("the trigger collapses and expands it", async () => {
    const view = mountSidebar();
    view.part("trigger")?.click();
    await view.settle();
    expect(view.state.open).toBe(false);
    expect(view.part("root")?.getAttribute("data-state")).toBe("collapsed");
    view.api.setOpen(true);
    await view.settle();
    expect(view.state.open).toBe(true);
    expect(view.changes.map((change) => change.reason)).toEqual([
      "trigger",
      "set-open",
    ]);
  });

  test("pressing an entry makes it the active page", async () => {
    const view = mountSidebar();
    view.part("item", "Duskblade")?.click();
    await view.settle();
    expect(view.state.value).toBe("Duskblade");
    expect(view.part("item", "Duskblade")?.getAttribute("aria-current")).toBe(
      "page"
    );
    expect(view.part("item", "Ironfang")?.hasAttribute("aria-current")).toBe(
      false
    );
  });

  test("setValue takes entries from `items` too, and refuses others", async () => {
    const view = mountSidebar({ items: ["Dragon"] });
    view.api.setValue("dragon");
    await view.settle();
    expect(view.state.value).toBe("Dragon");
    expect(() => view.api.setValue("Excalibur")).toThrow(
      'No nav entry "Excalibur"'
    );
    expect(() => view.api.setOpen("yes" as unknown as boolean)).toThrow(
      "setOpen takes true or false"
    );
  });

  test("renders its state on the server", () => {
    const html = checkServer(sidebar, { defaultOpen: false }, MARKUP);
    expect(html).toContain('data-state="collapsed"');
    expect(html).toContain('aria-expanded="false"');
  });
});
