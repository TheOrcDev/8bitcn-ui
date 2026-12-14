import { docs } from "fumadocs-mdx:collections/server";
import { loader } from "fumadocs-core/source";

export const source = loader({
  baseUrl: "/docs",
  // The same order on every build machine, and the mobile menu's
  // (scripts/nav-items.mjs sorts with "en" too).
  pageTree: { sort: { locales: "en" } },
  source: docs.toFumadocsSource(),
});
