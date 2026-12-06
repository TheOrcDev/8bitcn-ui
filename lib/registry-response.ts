import { track } from "@vercel/analytics/server";
import { connection, NextResponse } from "next/server";

// Shared by the /r/* route handlers.
//
// Caching: every variant has its own URL (`/r/dialog.json` is UI SDK,
// `/r/radix/dialog.json` and `/r/legacy-dialog.json` are Radix UI) and the
// body depends on nothing else in the request, so no cache can hand one
// variant's JSON to another's URL and no `Vary` is needed. Browsers may keep
// a response for a few minutes. There is deliberately no `s-maxage`: a CDN
// hit would skip the handler, and with it the "Registry download" event.
// The handler itself is cheap, because lib/package.ts caches the JSON.
export const REGISTRY_CACHE_CONTROL = "public, max-age=300";

const JSON_SUFFIX = ".json";

/** `dialog.json` → `dialog`; `null` when the segment doesn't end in `.json`. */
export function packageNameOf(segment: string): string | null {
  return segment.endsWith(JSON_SUFFIX) && segment.length > JSON_SUFFIX.length
    ? segment.slice(0, -JSON_SUFFIX.length)
    : null;
}

export function registryJson(body: unknown) {
  return NextResponse.json(body, {
    headers: { "Cache-Control": REGISTRY_CACHE_CONTROL },
  });
}

export function registryError(error: string, status: 400 | 404) {
  return NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Counts a download of an item that exists. Waits for a real request first,
 * so building the site (which prerenders every route) never counts one.
 */
export async function trackDownload(component: string) {
  await connection();
  if (process.env.NODE_ENV !== "production") {
    return;
  }
  try {
    await track("Registry download", { component });
  } catch (error) {
    console.error(error);
  }
}
