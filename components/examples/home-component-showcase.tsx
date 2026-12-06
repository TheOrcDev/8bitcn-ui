"use client";

import {
  ColumnOneSkeleton,
  FeatureColumnSkeleton,
  InteractiveColumnSkeleton,
} from "@/components/examples/home-component-showcase-skeleton";
import { defineIsland, LazyIsland } from "@/components/lazy-island";

// Each column is its own chunk. The server renders all three into the HTML;
// the browser loads a column's chunk only when it's used, on screen while the
// page is idle, or scrolled near. The server requires each column
// synchronously so the static HTML is complete; `typeof window` is a
// build-time constant, so browsers never get those requires (see
// defineIsland). Keep the check inline: bundlers only fold it there.

const columnOne = defineIsland(
  () =>
    import("./component-showcase/column-one").then(
      (module) => module.ColumnOne
    ),
  typeof window === "undefined"
    ? // biome-ignore lint/style/noCommonJs: Server-only synchronous render; see above.
      require("./component-showcase/column-one").ColumnOne
    : undefined
);
const featureColumn = defineIsland(
  () =>
    import("./component-showcase/feature-column").then(
      (module) => module.FeatureColumn
    ),
  typeof window === "undefined"
    ? // biome-ignore lint/style/noCommonJs: Server-only synchronous render; see above.
      require("./component-showcase/feature-column").FeatureColumn
    : undefined
);
const interactiveColumn = defineIsland(
  () =>
    import("./component-showcase/interactive-column").then(
      (module) => module.InteractiveColumn
    ),
  typeof window === "undefined"
    ? // biome-ignore lint/style/noCommonJs: Server-only synchronous render; see above.
      require("./component-showcase/interactive-column").InteractiveColumn
    : undefined
);

export default function HomeComponentShowcase() {
  return (
    <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <LazyIsland
        fallback={<ColumnOneSkeleton />}
        island={columnOne}
        name="column-one"
      />
      <LazyIsland
        fallback={<FeatureColumnSkeleton />}
        island={featureColumn}
        name="feature-column"
      />
      <LazyIsland
        fallback={<InteractiveColumnSkeleton />}
        island={interactiveColumn}
        name="interactive-column"
      />
    </div>
  );
}
