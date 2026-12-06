import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const { trackMock } = vi.hoisted(() => ({
  trackMock: vi.fn<(...args: unknown[]) => Promise<void>>(),
}));

vi.mock("@vercel/analytics/server", () => ({
  track: trackMock,
}));

import {
  resolveRegistryDownload,
  trackRegistryDownload,
} from "@/lib/registry-download";
import { REGISTRY_CACHE_CONTROL } from "@/lib/registry-response";
import { proxy } from "@/proxy";

const MAX_AGE_REGEX = /max-age=\d+/;
const S_MAXAGE_REGEX = /s-maxage=\d+/;
const STALE_WHILE_REVALIDATE_REGEX = /stale-while-revalidate=\d+/;

describe("REGISTRY_CACHE_CONTROL", () => {
  it("enables CDN caching with s-maxage and stale-while-revalidate", () => {
    expect(REGISTRY_CACHE_CONTROL).toContain("public");
    expect(REGISTRY_CACHE_CONTROL).toMatch(MAX_AGE_REGEX);
    expect(REGISTRY_CACHE_CONTROL).toMatch(S_MAXAGE_REGEX);
    expect(REGISTRY_CACHE_CONTROL).toMatch(STALE_WHILE_REVALIDATE_REGEX);
  });
});

describe("resolveRegistryDownload", () => {
  it("resolves known registry items, radix variants, legacy aliases, and the index", () => {
    expect(resolveRegistryDownload("/r/registry.json")).toBe("registry");
    expect(resolveRegistryDownload("/r/button.json")).toBe("button");
    expect(resolveRegistryDownload("/r/dialog.json")).toBe("dialog");
    expect(resolveRegistryDownload("/r/legacy-dialog.json")).toBe(
      "legacy-dialog"
    );
    expect(resolveRegistryDownload("/r/radix/dialog.json")).toBe(
      "radix/dialog"
    );
  });

  it("returns null for unknown items (404s) and malformed paths (400s)", () => {
    expect(resolveRegistryDownload("/r/does-not-exist.json")).toBeNull();
    expect(resolveRegistryDownload("/r/radix/does-not-exist.json")).toBeNull();
    expect(resolveRegistryDownload("/r/radix/dashboard-01.json")).toBeNull();
    expect(resolveRegistryDownload("/r/button")).toBeNull();
    expect(resolveRegistryDownload("/r/.json")).toBeNull();
    expect(resolveRegistryDownload("/r/radix/.json")).toBeNull();
    expect(resolveRegistryDownload("/r/radix/dialog/extra.json")).toBeNull();
  });

  it("ignores static behavior files and non-registry routes", () => {
    expect(resolveRegistryDownload("/r/behaviors.json")).toBeNull();
    expect(resolveRegistryDownload("/r/behaviors/badge.json")).toBeNull();
    expect(resolveRegistryDownload("/r/behaviors.schema.json")).toBeNull();
    expect(resolveRegistryDownload("/docs/components/button")).toBeNull();
  });
});

describe("proxy", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    vi.stubEnv("NODE_ENV", originalEnv ?? "test");
    trackMock.mockReset();
  });

  it("tracks valid GET requests via event.waitUntil without delaying the response", async () => {
    vi.stubEnv("NODE_ENV", "production");
    trackMock.mockResolvedValue(undefined);

    const pending: Promise<unknown>[] = [];
    const waitUntil = vi.fn((promise: Promise<unknown>) => {
      pending.push(promise);
    });
    const request = new NextRequest("https://www.8bitcn.com/r/dialog.json");

    const response = await proxy(request, { waitUntil } as never);

    expect(response?.headers.get("x-middleware-next")).toBe("1");
    expect(waitUntil).toHaveBeenCalledTimes(1);
    await Promise.all(pending);

    expect(trackMock).toHaveBeenCalledWith(
      "Registry download",
      { component: "dialog" },
      { request }
    );
  });

  it("does not track unknown items (404s), static behavior JSON, or non-GET requests", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const waitUntil = vi.fn();
    const requests = [
      new NextRequest("https://www.8bitcn.com/r/unknown-item.json"),
      new NextRequest("https://www.8bitcn.com/r/radix/unknown-item.json"),
      new NextRequest("https://www.8bitcn.com/r/behaviors.json"),
      new NextRequest("https://www.8bitcn.com/r/dialog.json", {
        method: "HEAD",
      }),
    ];

    for (const request of requests) {
      await proxy(request, { waitUntil } as never);
    }

    expect(waitUntil).not.toHaveBeenCalled();
    expect(trackMock).not.toHaveBeenCalled();
  });

  it("skips analytics outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const request = new NextRequest("https://www.8bitcn.com/r/button.json");

    await trackRegistryDownload("button", request);

    expect(trackMock).not.toHaveBeenCalled();
  });
});
