import { pageSchema } from "fumadocs-core/source/schema";
import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import { z } from "zod";
import { retroCodeTheme } from "./lib/code-theme";
import { docPathFor, remarkLazyPreviews } from "./lib/component-previews.mjs";
import { type DocMeta, expandLeafBody } from "./lib/expand-doc-source";

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    schema: pageSchema.extend({
      registry: z.string().optional(),
      install: z.boolean().optional(),
      imports: z.enum(["top"]).optional(),
      card: z.string().optional(),
    }),
  },
});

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
