import { defineConfig, defineDocs } from "fumadocs-mdx/config";

import { remarkLazyPreviews } from "./lib/component-previews.mjs";

export const docs = defineDocs({
  dir: "content/docs",
});

export default defineConfig({
  mdxOptions: {
    // After fumadocs' plugins, so search still indexes the original content.
    remarkPlugins: (plugins) => [...plugins, remarkLazyPreviews],
  },
});
