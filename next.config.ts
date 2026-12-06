import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const withMDX = createMDX();

const nextConfig: NextConfig = {
  cacheComponents: true,
  outputFileTracingIncludes: {
    "/docs/**/*": ["./content/docs/**/*"],
  },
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
