import { track } from "@vercel/analytics/server";
import { packageNameOf } from "@/lib/registry-response";
import {
  RADIX_PATH,
  radixItemNames,
  registryItemName,
} from "@/lib/registry-variants";
import registry from "@/registry.json";

const REGISTRY_PREFIX = "/r/";
const REGISTRY_INDEX_SEGMENT = "registry.json";

const KNOWN_PACKAGES = new Set(registry.items.map((item) => item.name));
const KNOWN_RADIX_PACKAGES = new Set(radixItemNames(registry.items));

/**
 * Maps a `/r/*` pathname to the tracked download name (`"registry"`,
 * `"button"`, `"radix/dialog"`, `"legacy-dialog"`), or `null` for unknown
 * items, malformed paths, and non-registry files such as `/r/behaviors.json`.
 */
export function resolveRegistryDownload(pathname: string): string | null {
  if (!pathname.startsWith(REGISTRY_PREFIX)) {
    return null;
  }

  const segments = pathname.slice(REGISTRY_PREFIX.length).split("/");

  if (segments.length === 1) {
    const [segment] = segments;
    if (segment === REGISTRY_INDEX_SEGMENT) {
      return "registry";
    }

    const name = packageNameOf(segment);
    return name !== null && KNOWN_PACKAGES.has(name) ? name : null;
  }

  if (segments.length === 2 && segments[0] === RADIX_PATH) {
    const name = packageNameOf(segments[1]);
    return name !== null && KNOWN_RADIX_PACKAGES.has(name)
      ? registryItemName(name, "radix")
      : null;
  }

  return null;
}

/**
 * Records a "Registry download" analytics event for a verified item.
 * Intended to be passed to `event.waitUntil(...)` from `proxy.ts` so it
 * runs before the CDN cache without delaying the response.
 */
export async function trackRegistryDownload(
  component: string,
  request: Pick<Request, "headers">
): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    return;
  }

  try {
    await track("Registry download", { component }, { request });
  } catch (error) {
    console.error(error);
  }
}
