import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import { retroCodeTheme } from "./lib/code-theme";
import { remarkLazyPreviews } from "./lib/component-previews.mjs";

export const docs = defineDocs({
  dir: "content/docs",
});

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      themes: {
        light: retroCodeTheme,
      },
      defaultColor: "light",
      transformers: [
        {
          name: "8bitcn:raw-code",
          pre(node) {
            node.properties["data-raw"] = this.source;
          },
          code(node) {
            node.properties["data-code-block"] = "";
          },
        },
      ],
    },
    // After fumadocs' plugins, so search still indexes the original content.
    remarkPlugins: (plugins) => [...plugins, remarkLazyPreviews],
  },
});
