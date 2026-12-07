import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./sponsors", () => ({
  default: () => <section>Loaded sponsors</section>,
  HomepageSponsors: () => <section>Loaded sponsors</section>,
}));

import { HomeSponsors } from "./home-sponsors";

afterEach(() => {
  cleanup();
});

describe("HomeSponsors", () => {
  it("reserves space, then renders the sponsor section after a client-side navigation", async () => {
    const view = render(<HomeSponsors />);
    expect(view.container.querySelector(".min-h-\\[2400px\\]")).toBeTruthy();
    expect(screen.queryByText("Loaded sponsors")).toBeNull();

    expect(await screen.findByText("Loaded sponsors")).toBeTruthy();
    expect(screen.getAllByText("Loaded sponsors")).toHaveLength(1);
    expect(view.container.querySelector(".min-h-\\[2400px\\]")).toBeNull();
  });
});
