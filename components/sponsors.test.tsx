import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

vi.mock("./sponsors/lazy-mythic-sponsor", () => ({
  LazyMythicSponsor: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

vi.mock("./sponsors/lazy-sponsor-claim", () => ({
  LazySponsorClaim: () => <div>Claim</div>,
}));

import Sponsors, { HomepageSponsors } from "./sponsors";

afterEach(() => {
  cleanup();
});

describe("Sponsors", () => {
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
