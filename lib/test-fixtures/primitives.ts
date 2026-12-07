import type { OptionsOf, Primitive } from "@ui-sdk/core";
import { mount } from "@ui-sdk/core/testing";
import { afterEach } from "vitest";

export function createPrimitiveHarness<P extends Primitive>(
  primitive: P,
  markup: string,
  defaults?: OptionsOf<P>
) {
  const mounted: { unmount: () => void }[] = [];
  afterEach(() => {
    for (const view of mounted.splice(0)) {
      view.unmount();
    }
  });
  return (options?: OptionsOf<P>) => {
    const view = mount(
      primitive,
      options ?? defaults ?? ({} as OptionsOf<P>),
      markup
    );
    mounted.push(view);
    return view;
  };
}
