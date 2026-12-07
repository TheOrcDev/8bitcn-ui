import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { resetPageActivityForTests } from "@/lib/page-activity";
import { stubIntersectionObserver } from "@/lib/test-fixtures/dom";

const mythicRenderMock = vi.fn();
const claimRenderMock = vi.fn();

vi.mock("../mythic-sponsor", () => ({
  default: (props: Record<string, unknown>) => {
    mythicRenderMock(props);
    return <div data-testid="loaded-mythic" />;
  },
}));

vi.mock("../sponsor-claim", () => ({
  default: (props: Record<string, unknown>) => {
    claimRenderMock(props);
    return <div data-testid={`loaded-claim-${String(props.tier)}`} />;
  },
}));

import { LazyMythicSponsor } from "./lazy-mythic-sponsor";
import { LazySponsorClaim } from "./lazy-sponsor-claim";

const MYTHIC_PROPS = {
  alt: "Shadcn Blocks",
  className: "p-4",
  height: 250,
  src: "/sponsors/shadcn-blocks.svg",
  width: 250,
} as const;

let io: ReturnType<typeof stubIntersectionObserver>;

function activateAllObservers() {
  io.triggerAll(true);
  window.dispatchEvent(new Event("scroll"));
}

beforeEach(() => {
  io = stubIntersectionObserver();
});

afterEach(() => {
  cleanup();
  claimRenderMock.mockReset();
  mythicRenderMock.mockReset();
  resetPageActivityForTests();
  vi.unstubAllGlobals();
});

describe("lazy sponsor integrations", () => {
  it("keeps heavy children unloaded and preserves the mythic fallback", () => {
    render(<LazyMythicSponsor {...MYTHIC_PROPS} />);

    const fallback = screen.getByRole("img", { name: "Shadcn Blocks" });
    expect(fallback.getAttribute("height")).toBe("250");
    expect(fallback.getAttribute("width")).toBe("250");
    expect(fallback.className).toContain("p-4");
    expect(screen.queryByTestId("loaded-mythic")).toBeNull();
    expect(mythicRenderMock).not.toHaveBeenCalled();
  });

  it("loads the foil component once after intersection", async () => {
    render(<LazyMythicSponsor {...MYTHIC_PROPS} />);
    await act(async () => activateAllObservers());

    await waitFor(() =>
      expect(screen.getByTestId("loaded-mythic")).toBeTruthy()
    );
    expect(mythicRenderMock).toHaveBeenCalledOnce();
    expect(mythicRenderMock).toHaveBeenCalledWith(
      expect.objectContaining({
        className: "p-4",
        height: 250,
        src: "/sponsors/shadcn-blocks.svg",
        width: 250,
      })
    );
  });

  it("preserves every checkout tier and prop after loading", async () => {
    const tiers = ["mythic", "legendary", "regular"] as const;
    render(
      tiers.map((tier) => (
        <LazySponsorClaim
          className="cursor-pointer"
          key={tier}
          labelClassName={`size-${tier}`}
          text="Be here"
          textClassName="retro text-xs"
          tier={tier}
        />
      ))
    );

    expect(screen.getAllByText("Be here")).toHaveLength(3);
    expect(claimRenderMock).not.toHaveBeenCalled();
    for (const placeholder of screen.getAllByText("Be here")) {
      expect(io.observed).toContain(placeholder.parentElement);
    }
    await act(async () => activateAllObservers());

    await waitFor(() => expect(claimRenderMock).toHaveBeenCalledTimes(3));
    for (const tier of tiers) {
      expect(claimRenderMock).toHaveBeenCalledWith({
        className: "cursor-pointer",
        labelClassName: `size-${tier}`,
        text: "Be here",
        textClassName: "retro text-xs",
        tier,
      });
    }
  });

  it("loads integrations immediately without IntersectionObserver", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    render(
      <>
        <LazyMythicSponsor
          alt="Shadcn Blocks"
          src="/sponsors/shadcn-blocks.svg"
        />
        <LazySponsorClaim text="Be here" tier="regular" />
      </>
    );

    await waitFor(() => expect(mythicRenderMock).toHaveBeenCalledOnce());
    await waitFor(() => expect(claimRenderMock).toHaveBeenCalledOnce());
  });
});
