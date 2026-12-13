import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { expandDocSource } from "@/lib/expand-doc-source";

import { GET, generateStaticParams } from "./route";

const DOCS_DIR = join(process.cwd(), "content/docs");
const MDX_EXT = /\.mdx$/;

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

// The real Fumadocs loader over the real content/docs files, so slugs
// resolve the same way the site's `source` resolves them. Only the "raw"
// text exists (source.config.ts has no processed Markdown).
vi.mock("@/lib/source", async () => {
  const { loader } = await import("fumadocs-core/source");
  const dir = join(process.cwd(), "content/docs");
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith(".mdx"))
    .map((path) => ({
      type: "page" as const,
      path,
      data: {
        title: path,
        getText: (type: string) =>
          type === "raw"
            ? Promise.resolve(readFileSync(join(dir, path), "utf8"))
            : Promise.reject(new Error(`no ${type} text`)),
      },
    }));
  return { source: loader({ baseUrl: "/docs", source: { files } }) };
});

/** What "Copy Page" copies for a content file (app/docs/[[...slug]]/page.tsx). */
function copyPageText(file: string) {
  const raw = readFileSync(join(DOCS_DIR, file), "utf8");
  return expandDocSource(raw, file.replace(MDX_EXT, ""));
}

function get(slug?: string[]) {
  return GET(new Request("http://localhost/llms.mdx"), {
    params: Promise.resolve({ slug }),
  });
}

describe("GET /llms.mdx/[[...slug]] (View as Markdown)", () => {
  it.each([
    ["a component", ["components", "switch"], "components/switch.mdx"],
    [
      "a block",
      ["blocks", "advanced", "advanced1"],
      "blocks/advanced/advanced1.mdx",
    ],
    ["a nested index", ["blocks", "advanced"], "blocks/advanced/index.mdx"],
    ["the docs index", undefined, "index.mdx"],
  ])("serves %s as the Copy Page text", async (_, slug, file) => {
    const response = await get(slug);

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe(
      "text/markdown; charset=utf-8"
    );
    const body = await response.text();
    expect(body.length).toBeGreaterThan(0);
    expect(body).toBe(copyPageText(file));
  });

  it("serves every prerendered page, the docs index as slug []", async () => {
    const params = generateStaticParams();
    const files = readdirSync(DOCS_DIR, { recursive: true, encoding: "utf8" });

    expect(params).toHaveLength(files.filter((f) => MDX_EXT.test(f)).length);
    expect(params).toContainEqual({ slug: [] });
    for (const { slug } of params) {
      const response = await get(slug);
      expect(response.status, slug.join("/")).toBe(200);
    }
  });

  it("returns 404 for a missing page", async () => {
    const response = await get(["components", "does-not-exist"]);

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toBe(
      "text/plain; charset=utf-8"
    );
  });
});
