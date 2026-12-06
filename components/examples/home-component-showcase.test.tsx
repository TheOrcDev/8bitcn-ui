import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./component-showcase/column-one", () => ({
  ColumnOne: () => <div>Column one</div>,
}));
vi.mock("./component-showcase/feature-column", () => ({
  FeatureColumn: () => <div className="lg:col-span-2">Feature column</div>,
}));
vi.mock("./component-showcase/interactive-column", () => ({
  InteractiveColumn: () => <div>Interactive column</div>,
}));

import HomeComponentShowcase from "./home-component-showcase";

afterEach(() => {
  cleanup();
});

describe("HomeComponentShowcase", () => {
  // Runs first: once a column chunk has loaded, it renders without a skeleton.
  it("shows 8bit skeletons while a client-side navigation loads the columns", () => {
    const view = render(<HomeComponentShowcase />);
    expect(
      view.container.querySelectorAll('[data-slot="skeleton"]').length
    ).toBeGreaterThan(0);
  });

  it("renders the three columns as grid items of one grid", async () => {
    const view = render(<HomeComponentShowcase />);
    const grid = view.container.querySelector(".lg\\:grid-cols-4");
    expect(grid).toBeTruthy();
    const islands = grid?.querySelectorAll(":scope > [data-island]");
    expect([...(islands ?? [])].map((island) => island.className)).toEqual([
      "contents",
      "contents",
      "contents",
    ]);

    expect(await screen.findByText("Column one")).toBeTruthy();
    expect(await screen.findByText("Feature column")).toBeTruthy();
    expect(await screen.findByText("Interactive column")).toBeTruthy();
    expect(view.container.querySelector('[data-slot="skeleton"]')).toBeNull();
  });
});
