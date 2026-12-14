import type { InferPageType } from "fumadocs-core/source";

import { expandDocSource } from "@/lib/expand-doc-source";
import type { source } from "@/lib/source";

const MDX_EXT = /\.mdx$/;

/**
 * A docs page as Markdown: what "Copy Page" copies, what `<page>.md` serves
 * (app/llms.mdx) and what each llms-full.txt section holds.
 */
export async function pageMarkdown(page: InferPageType<typeof source>) {
  const raw = await page.data.getText("raw");
  return expandDocSource(raw, page.path.replace(MDX_EXT, ""));
}
