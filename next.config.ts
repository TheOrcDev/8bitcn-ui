import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const withMDX = createMDX();

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Keep 16.3 prefetch: docs sidebar/prev-next were not prefetched, and
  // Partial Prefetching would pull large chapter-intro image preloads.
  partialPrefetching: false,
  outputFileTracingIncludes: {
    "/docs/**/*": ["./content/docs/**/*"],
    "/llms.mdx/**/*": ["./content/docs/**/*"],
  },
  // Self-hosted font files carry their version in the name (v16-latin.woff2).
  headers: async () => [
    {
      source: "/fonts/:path*",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
  ],
  // "View as Markdown" (components/docs-copy-page.tsx) links to `<page>.md`.
  // `:path*` may be empty, so this also covers /docs.md.
  rewrites: async () => [
    { source: "/docs/:path*.md", destination: "/llms.mdx/:path*" },
  ],
  turbopack: {
    resolveAlias: {
      // Docs preview bodies (lib/component-previews.mjs): lazy chunks in the
      // browser, static imports on the server so prerendering stays sync.
      "@/previews": {
        browser: "./previews/index.ts",
        default: "./previews/server.ts",
      },
    },
  },
};

export default withMDX(nextConfig);
