import { checkServer, mount } from "@ui-sdk/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import {
  type ChartOptions,
  chart,
  describeChartPoint,
} from "@/components/ui/8bit/primitives/chart";

const DATA = [
  { month: "January", desktop: 186, mobile: 80 },
  { month: "February", desktop: 305, mobile: 200 },
  { month: "March", desktop: 237, mobile: 120 },
] as const;

const CONFIG = {
  desktop: { color: "var(--chart-1)", label: "Desktop" },
  mobile: { color: "var(--chart-2)", label: "Mobile" },
};

const MARKUP = `<root aria-label="Visitors by month"></root>`;

type Mounted = ReturnType<typeof mount<typeof chart>>;

let mounted: Mounted | undefined;

function render(options: ChartOptions = { config: CONFIG, data: DATA }) {
  mounted = mount(chart, options, MARKUP);
  return mounted;
}

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
});

describe("chart primitive", () => {
  it("renders a named figure on the server", () => {
    const html = checkServer(chart, { config: CONFIG, data: DATA }, MARKUP);

    expect(html).toContain('data-slot="chart"');
    expect(html).toContain('role="figure"');
    expect(html).toContain('aria-label="Visitors by month"');
  });

  it("exposes its series and points from the config and the rows", () => {
    const view = render();

    expect(view.state.series).toEqual([
      { key: "desktop", label: "Desktop" },
      { key: "mobile", label: "Mobile" },
    ]);
    expect(view.state.points).toEqual([
      { desktop: 186, label: "January", mobile: 80 },
      { desktop: 305, label: "February", mobile: 200 },
      { desktop: 237, label: "March", mobile: 120 },
    ]);
    expect(view.state).toMatchObject({ highlighted: null, tooltip: null });
  });

  it("highlights a point by index or label and describes its tooltip", () => {
    const view = render();

    view.api.highlight(1);
    expect(view.state).toMatchObject({
      highlighted: 1,
      tooltip: "February: Desktop 305, Mobile 200",
    });
    expect(view.root.getAttribute("data-highlighted")).toBe("1");
    expect(view.changes.at(-1)).toMatchObject({
      key: "highlighted",
      value: 1,
    });

    view.api.highlight("march");
    expect(view.state.highlighted).toBe(2);
  });

  it("refuses points it doesn't have", () => {
    const view = render();

    expect(() => view.api.highlight(3)).toThrow(
      "No point 3. Points: 0 January, 1 February, 2 March."
    );
    expect(() => view.api.highlight("July")).toThrow('No point "July"');
    expect(view.state.highlighted).toBeNull();
  });

  it("clears the highlight", () => {
    const view = render();
    view.api.highlight(0);

    view.api.clear();

    expect(view.state).toMatchObject({ highlighted: null, tooltip: null });
    expect(view.root.hasAttribute("data-highlighted")).toBe(false);
  });

  it("falls back to every numeric field without a config", () => {
    const view = render({ data: DATA });

    expect(view.state.series.map((entry) => entry.key)).toEqual([
      "desktop",
      "mobile",
    ]);
    view.unmount();

    expect(() => render({}).api.highlight(0)).toThrow("no points");
  });

  it("writes the tooltip text from the series labels", () => {
    expect(
      describeChartPoint({ desktop: 99, label: "June" }, [
        { key: "desktop", label: "Desktop" },
      ])
    ).toBe("June: Desktop 99");
  });
});
