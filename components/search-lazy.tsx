"use client";

import type { SharedProps } from "fumadocs-ui/components/dialog/search";
import { lazy } from "react";

// The search dialog pulls in fumadocs' result renderer (parse5, micromark,
// mdast/hast: about 106 KB compressed), so it loads on first use: ⌘K, a click,
// or earlier when the search button is hovered or focused.

let pending: Promise<typeof import("@/components/search")> | undefined;

export function preloadSearchDialog() {
  pending ??= import("@/components/search");
  return pending;
}

const LazySearchDialog = lazy(preloadSearchDialog);

export default function SearchDialog(props: SharedProps) {
  return <LazySearchDialog {...props} />;
}
