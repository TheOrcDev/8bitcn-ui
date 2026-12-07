import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./sponsors/lazy-sponsor-claim", () => ({
  LazySponsorClaim: ({ tier }: { tier: string }) => (
    <div data-testid={`claim-${tier}`}>Be here</div>
  ),
}));

vi.mock("./sponsors/lazy-mythic-sponsor", () => ({
  LazyMythicSponsor: ({ alt }: { alt: string }) => <span>{alt}</span>,
}));

import Sponsors from "./sponsors";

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
});
