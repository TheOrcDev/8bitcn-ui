import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ComponentPreview from "@/components/component-preview";

vi.mock("@/components/open-in-v0-button", () => ({
  OpenInV0Button: () => null,
}));

// Both previews have a behaviors file, which the card loads lazily. Wait for
// it (the card gets data-behavior-count) so the import doesn't land after the
// test environment is torn down.
async function behaviorsLoaded(container: HTMLElement) {
  await waitFor(() =>
    expect(container.querySelector("[data-behavior-count]")).toBeTruthy()
  );
}

function DemoBlock({
  headingAs: Heading = "h1",
}: {
  headingAs?: "h1" | "h2" | "h3";
}) {
  return <Heading>BUILD YOUR RETRO EMPIRE</Heading>;
}

describe("ComponentPreview", () => {
  it("demotes demo headings for known block previews", async () => {
    const { container } = render(
      <ComponentPreview name="hero1" title="Hero 1 — Centered">
        <DemoBlock />
      </ComponentPreview>
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "BUILD YOUR RETRO EMPIRE",
      })
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    await behaviorsLoaded(container);
  });

  it("leaves regular component previews unchanged", async () => {
    const { container } = render(
      <ComponentPreview name="button" title="8-bit button component">
        <DemoBlock />
      </ComponentPreview>
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "BUILD YOUR RETRO EMPIRE",
      })
    ).toBeTruthy();
    await behaviorsLoaded(container);
  });
});
