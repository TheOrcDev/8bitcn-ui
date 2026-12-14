import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

vi.mock("./sponsors/lazy-sponsor-claim", () => ({
  LazySponsorClaim: ({ tier }: { tier: string }) => (
    <div data-testid={`claim-${tier}`}>Be here</div>
  ),
}));

vi.mock("./sponsors/lazy-mythic-sponsor", () => ({
  LazyMythicSponsor: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

import Sponsors, { HomepageSponsors } from "./sponsors";

afterEach(() => {
  cleanup();
});

describe("Sponsors", () => {
  it("renders exactly one claim slot per tier", () => {
    render(<Sponsors />);

    expect(screen.getAllByText("Be here")).toHaveLength(3);
    for (const tier of ["mythic", "legendary", "regular"]) {
      expect(screen.getAllByTestId(`claim-${tier}`)).toHaveLength(1);
    }
  });

  it("keeps an h1 on the dedicated sponsors page with h2 tiers", () => {
    render(<Sponsors />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Sponsors" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "MYTHIC Sponsors" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "LEGENDARY Sponsors" })
    ).toBeTruthy();
  });

  it("nests homepage tier headings under the section h2", () => {
    render(<HomepageSponsors />);

    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    expect(
      screen.getByRole("heading", { level: 2, name: "Sponsors" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 3, name: "MYTHIC Sponsors" })
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 3, name: "LEGENDARY Sponsors" })
    ).toBeTruthy();
  });
});
