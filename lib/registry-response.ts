import { NextResponse } from "next/server";

// Shared by the /r/* route handlers.
//
// Caching: every variant has its own URL (`/r/dialog.json` is UI SDK,
// `/r/radix/dialog.json` and `/r/legacy-dialog.json` are Radix UI) and the
// body depends on nothing else in the request, so no cache can hand one
// variant's JSON to another's URL and no `Vary` is needed. Responses are
// cached at the CDN (Vercel purges edge cache on every deploy) while browsers
// revalidate after 5 minutes. Download counting runs in `proxy.ts` before the
// edge cache, so cached hits are still counted without delaying responses.
export const REGISTRY_CACHE_CONTROL =
  "public, max-age=300, s-maxage=86400, stale-while-revalidate=604800";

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
