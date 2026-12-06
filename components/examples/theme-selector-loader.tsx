"use client";

import { lazy, Suspense } from "react";

// A separate chunk: the docs route bundles every client component its MDX
// imports into every docs page, and these controls are only on one of them.
const ThemeSelectorControls = lazy(() =>
  import("@/components/examples/theme-selector-controls").then((module) => ({
    default: module.ThemeSelectorControls,
  }))
);

export function ThemeSelectorControlsLoader() {
  return (
    <Suspense fallback={null}>
      <ThemeSelectorControls />
    </Suspense>
  );
}
