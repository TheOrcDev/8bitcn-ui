import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/8bit/pagination";

afterEach(cleanup);

describe("Pagination", () => {
  it("renders the Radix-era static links without pageCount", () => {
    render(
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationLink href="#1">1</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#2" isActive>
              2
            </PaginationLink>
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
    const current = screen.getByRole("link", { name: "2" });
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(current.getAttribute("href")).toBe("#2");
    expect(screen.getByRole("link", { name: "1" }).hasAttribute("aria-current"))
      .toBe(false);
  });

  it("holds the page with pageCount, taking pages from numeric children", async () => {
    const onPageChange = vi.fn();
    render(
      <Pagination aria-label="Pages" onPageChange={onPageChange} pageCount={3}>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious />
          </PaginationItem>
          {[1, 2, 3].map((page) => (
            <PaginationItem key={page}>
              <PaginationLink>{page}</PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );

    expect(
      screen.getByRole("button", { name: "1" }).getAttribute("aria-current")
    ).toBe("page");
    await userEvent.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(onPageChange).toHaveBeenLastCalledWith(2, expect.anything());
    expect(
      screen.getByRole("button", { name: "2" }).getAttribute("aria-current")
    ).toBe("page");
  });
});
