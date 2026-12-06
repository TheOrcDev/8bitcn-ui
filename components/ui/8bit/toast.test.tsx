import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

import { Toaster, toast } from "@/components/ui/8bit/toast";

const hosts = () => document.querySelectorAll('[data-slot="toaster-host"]');

describe("toast", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("uses a Toaster that just mounted, before React runs its effects", async () => {
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);

    // The ▶ Test player remounts a preview: its Toaster goes, then a new one
    // commits. A press can land after that commit but before React runs the
    // commit's passive effects; toast() must use the new Toaster then, not
    // mount a second region of its own.
    const called = new Promise<void>((resolve) => {
      const observer = new MutationObserver(() => {
        observer.disconnect();
        toast("Saved");
        resolve();
      });
      observer.observe(document.body, {
        attributes: true,
        childList: true,
        subtree: true,
      });
    });
    root.render(<Toaster />);
    await called;

    expect(hosts()).toHaveLength(0);
    await act(async () => root.unmount());
  });
});
