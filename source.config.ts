import { defineConfig } from "fumadocs-mdx/config";
import { retroCodeTheme } from "./lib/code-theme";
import { docPathFor, remarkLazyPreviews } from "./lib/component-previews.mjs";
import { type DocMeta, expandLeafBody } from "./lib/expand-doc-source";

export default defineConfig({
  plugins: [
    {
      name: "8bitcn:expand-doc-source",
      doc: {
        vfile(file) {
          const docPath = docPathFor(process.cwd(), this.filePath);
          if (!docPath) {
            return;
          }
          const meta = (file.data.frontmatter ?? {}) as DocMeta;
          file.value = expandLeafBody(String(file.value), docPath, meta);
        },
      },
    },
  ],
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
