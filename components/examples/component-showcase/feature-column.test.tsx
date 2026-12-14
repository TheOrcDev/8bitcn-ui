import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const gameOverProps: Array<{ headingAs?: string }> = [];
const notFoundProps: Array<{ headingAs?: string }> = [];

vi.mock("@/components/ui/8bit/blocks/game-over", () => ({
  default: (props: { headingAs?: string }) => {
    gameOverProps.push(props);
    return <div>Game Over demo</div>;
  },
}));

vi.mock("@/components/ui/8bit/blocks/not-found1", () => ({
  default: (props: { headingAs?: string }) => {
    notFoundProps.push(props);
    return <div>Not found demo</div>;
  },
}));

vi.mock("./showcase-date-picker", () => ({
  ShowcaseDatePicker: () => <div>Date picker</div>,
}));

import { FeatureColumn } from "./feature-column";

afterEach(() => {
  cleanup();
  gameOverProps.length = 0;
  notFoundProps.length = 0;
});

describe("FeatureColumn", () => {
  it("demotes registry demo headings so the homepage can keep a single h1", () => {
    render(<FeatureColumn />);

    expect(gameOverProps.at(-1)?.headingAs).toBe("h2");
    expect(notFoundProps.at(-1)?.headingAs).toBe("h2");
  });
});
