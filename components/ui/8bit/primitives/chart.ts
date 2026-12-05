import { createChange, definePrimitive } from "@ui-sdk/core";

/** One series the chart draws, from its config: `{ key: "desktop", label: "Desktop" }`. */
export interface ChartSeries {
  key: string;
  label: string;
}

/** One x position: its label and each series' value, like `{ label: "January", desktop: 186 }`. */
export type ChartPoint = { label: string } & Record<string, number | string>;

export type ChartRow = Record<string, unknown>;

export interface ChartSeriesConfig {
  label?: unknown;
}

export interface ChartOptions {
  /** Series config, keyed like the data: `{ desktop: { label: "Desktop" } }`. */
  config?: Record<string, ChartSeriesConfig>;
  /** The rows the chart plots. */
  data?: readonly ChartRow[];
  /** The row field that names each point. Defaults to the first text field. */
  labelKey?: string;
}

export interface ChartPrimitiveState {
  /** The highlighted point's index, or `null`. Its tooltip is shown while set. */
  highlighted: number | null;
  points: ChartPoint[];
  series: ChartSeries[];
  /** The highlighted point as text, like `"January: Desktop 186, Mobile 80"`. */
  tooltip: string | null;
}

interface Derived {
  points: ChartPoint[];
  series: ChartSeries[];
}

const EMPTY: Derived = { points: [], series: [] };
const derivedCache = new WeakMap<
  readonly ChartRow[],
  { config: unknown; derived: Derived; labelKey: string | undefined }
>();

function findLabelKey(rows: readonly ChartRow[], labelKey?: string): string {
  if (labelKey) {
    return labelKey;
  }
  const first = rows[0] ?? {};
  return (
    Object.keys(first).find((key) => typeof first[key] === "string") ?? "label"
  );
}

function seriesLabel(key: string, config: ChartSeriesConfig | undefined) {
  return typeof config?.label === "string" ? config.label : key;
}

function derive(options: ChartOptions): Derived {
  const rows = options.data;
  if (!rows || rows.length === 0) {
    return EMPTY;
  }
  const cached = derivedCache.get(rows);
  if (
    cached &&
    cached.config === options.config &&
    cached.labelKey === options.labelKey
  ) {
    return cached.derived;
  }

  const labelKey = findLabelKey(rows, options.labelKey);
  const numericKeys = new Set<string>();
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      if (key !== labelKey && typeof value === "number") {
        numericKeys.add(key);
      }
    }
  }
  const config = options.config ?? {};
  const configured = Object.keys(config).filter((key) => numericKeys.has(key));
  const keys = configured.length > 0 ? configured : [...numericKeys];
  const series = keys.map((key) => ({ key, label: seriesLabel(key, config[key]) }));
  const points = rows.map((row, index) => {
    const point: ChartPoint = {
      label: String(row[labelKey] ?? index + 1),
    };
    for (const key of keys) {
      const value = row[key];
      if (typeof value === "number" || typeof value === "string") {
        point[key] = value;
      }
    }
    return point;
  });

  const derived = { points, series };
  derivedCache.set(rows, {
    config: options.config,
    derived,
    labelKey: options.labelKey,
  });
  return derived;
}

/** `"January: Desktop 186, Mobile 80"`, the text the tooltip shows. */
export function describeChartPoint(
  point: ChartPoint,
  series: readonly ChartSeries[]
): string {
  const values = series
    .filter((entry) => point[entry.key] !== undefined)
    .map((entry) => `${entry.label} ${String(point[entry.key])}`);
  return `${point.label}: ${values.join(", ")}`;
}

function listPoints(points: readonly ChartPoint[]): string {
  return points.map((point, index) => `${index} ${point.label}`).join(", ");
}

/**
 * A read-only chart: what it plots (`series` and `points`) is in the agent
 * snapshot, and `highlight` shows the tooltip of one point, by index or by
 * label. The 8-bit `ChartContainer` renders it around recharts.
 */
export const chart = definePrimitive({
  name: "chart",
  options: { config: "value", data: "value", labelKey: "string" },
  controlled: ["highlighted", "points", "series", "tooltip"],
  state: (options: ChartOptions): ChartPrimitiveState => ({
    ...derive(options),
    highlighted: null,
    tooltip: null,
  }),
  sync: (options) => derive(options),
  api: (context) => {
    const change = createChange(context);

    const resolve = (point: unknown): number => {
      const { points } = context.store.get();
      if (typeof point === "number" && Number.isInteger(point)) {
        if (point >= 0 && point < points.length) {
          return point;
        }
      } else if (typeof point === "string") {
        const wanted = point.trim().toLowerCase();
        const index = points.findIndex(
          (entry) => entry.label.toLowerCase() === wanted
        );
        if (index !== -1) {
          return index;
        }
        const numeric = Number(wanted);
        if (wanted !== "" && Number.isInteger(numeric)) {
          return resolve(numeric);
        }
      }
      throw new Error(
        points.length === 0
          ? "This chart has no points."
          : `No point ${JSON.stringify(point)}. Points: ${listPoints(points)}.`
      );
    };

    return {
      /** Shows the tooltip of one point, by index (from 0) or by its label. */
      highlight: (point: number | string, event?: Event) => {
        const index = resolve(point);
        const { points, series } = context.store.get();
        const target = points[index];
        if (!target) {
          return;
        }
        if (change("highlighted", index, { event, reason: "highlight" })) {
          context.store.set({ tooltip: describeChartPoint(target, series) });
        }
      },
      /** Hides the highlighted point's tooltip. */
      clear: (event?: Event) => {
        if (context.store.get().highlighted === null) {
          return;
        }
        if (change("highlighted", null, { event, reason: "clear" })) {
          context.store.set({ tooltip: null });
        }
      },
    };
  },
  slots: (slot) => ({
    root: slot<Record<never, never>, { highlighted: number | null }>({
      role: "figure",
      state: (state) => ({ highlighted: state.highlighted }),
      attrs: (state) => ({
        "data-highlighted":
          state.highlighted === null ? undefined : String(state.highlighted),
      }),
    }),
  }),
  agent: { actions: ["highlight", "clear"] },
});
