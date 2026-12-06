"use client";

import { lazy, Suspense } from "react";

// A separate chunk: the docs route bundles every client component its MDX
// imports into every docs page, and this example is only on one of them.
const ThemeSelectorExample = lazy(
  () => import("@/components/examples/theme-selector")
);

export function ThemeSelectorLoader({ hasRadix }: { hasRadix: boolean }) {
  return (
    <Suspense fallback={null}>
      <ThemeSelectorExample hasRadix={hasRadix} />
    </Suspense>
  );
}
