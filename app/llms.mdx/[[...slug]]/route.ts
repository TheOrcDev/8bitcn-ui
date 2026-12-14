import { cacheLife } from "next/cache";

import { pageMarkdown } from "@/lib/page-markdown";
import { source } from "@/lib/source";

// "View as Markdown" links to `<page>.md`; next.config rewrites
// /docs/:path*.md (and /docs.md) here.
export function generateStaticParams() {
  return source.generateParams();
}

// Docs content only changes with a deploy. Caching each page's Markdown
// (keyed by slug) lets cacheComponents prerender the route instead of
// reading the file per request. `pnpm dev` skips the cache.
const isDev = process.env.NODE_ENV === "development";

async function cachedMarkdown(slug: string[] | undefined) {
  "use cache";
  cacheLife("max");
  const page = source.getPage(slug);
  return page ? await pageMarkdown(page) : "";
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> }
) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) {
    return new Response("Not found\n", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const markdown = isDev
    ? await pageMarkdown(page)
    : await cachedMarkdown(slug);
  return new Response(markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
