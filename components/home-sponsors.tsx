"use client";

import { defineIsland, LazyIsland } from "@/components/lazy-island";

// Server-rendered, so the section has its real height from the first paint
// (no placeholder to shift). Its client code loads only once scrolling brings
// it near. The server requires it synchronously (see defineIsland).
const sponsors = defineIsland(
  () => import("./sponsors").then((module) => module.default),
  typeof window === "undefined"
    ? // biome-ignore lint/style/noCommonJs: Server-only synchronous render; see defineIsland.
      require("./sponsors").default
    : undefined
);

export function HomeSponsors() {
  return (
    <LazyIsland
      fallback={<div className="min-h-[2400px] md:min-h-[1800px]" />}
      island={sponsors}
      name="sponsors"
      rootMargin="800px 0px"
    />
  );
}
