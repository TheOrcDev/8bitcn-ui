import { loader } from "fumadocs-core/source";
import { pageSchema } from "fumadocs-core/source/schema";
import { defineDocs } from "fumadocs-mdx/macro";
import { z } from "zod";

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    async: false,
    schema: pageSchema.extend({
      registry: z.string().optional(),
      install: z.boolean().optional(),
      imports: z.enum(["top"]).optional(),
      card: z.string().optional(),
    }),
  },
});

export const source = loader({
  baseUrl: "/docs",
  // The same order on every build machine, and the mobile menu's
  // (scripts/nav-items.mjs sorts with "en" too).
  pageTree: { sort: { locales: "en" } },
  source: docs.toFumadocsSource(),
});
