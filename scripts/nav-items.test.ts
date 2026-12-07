import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loader } from "fumadocs-core/source";
import { describe, expect, it } from "vitest";

import {
  frontmatterTitle,
  navComponents,
  navItemsJson,
  OUT,
} from "./nav-items.mjs";

const DOCS = join(process.cwd(), "content/docs/components");

describe("mobile nav components", () => {
  it("config/nav-items.generated.json is up to date (run node scripts/nav-items.mjs)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(navItemsJson());
  });

  it("lists every component page once, in the docs sidebar's order", () => {
    // The sidebar is Fumadocs' page tree of content/docs with no meta.json,
    // with the locale pinned so the test passes in every locale.
    const { pageTree } = loader({
      baseUrl: "/docs",
      pageTree: { sort: { locales: "en" } },
      source: {
        files: readdirSync(DOCS).map((file) => ({
          type: "page" as const,
          path: `components/${file}`,
          data: { title: file },
        })),
      },
    });
    const folder = pageTree.children.find((node) => node.type === "folder");
    const sidebarUrls =
      folder?.type === "folder"
        ? folder.children.flatMap((node) =>
            node.type === "page" && node.url !== "/docs/components"
              ? node.url
              : []
          )
        : [];

    expect(sidebarUrls).toContain("/docs/components/xp-bar");
    expect(navComponents().map((item) => item.url)).toEqual(sidebarUrls);
  });

  it("uses each page's full title", () => {
    const titles = new Map(
      navComponents().map((item) => [item.url, item.title])
    );
    expect(titles.get("/docs/components/xp-bar")).toBe("XP Bar");
    expect(titles.get("/docs/components/enemy-health-display")).toBe(
      "Enemy Health Display"
    );
    expect(titles.get("/docs/components/retro-mode-switcher")).toBe(
      "Retro Mode Switcher"
    );
  });
});

describe("frontmatterTitle", () => {
  const page = (frontmatter: string) => `---\n${frontmatter}\n---\n\nBody\n`;

  it.each([
    ["title: XP Bar", "XP Bar"],
    ["title:   XP Bar   ", "XP Bar"],
    ['title: "XP Bar"', "XP Bar"],
    ["title: 'XP Bar'", "XP Bar"],
    ["description: x\ntitle: XP Bar\r", "XP Bar"],
  ])("reads %j", (frontmatter, title) => {
    expect(frontmatterTitle(page(frontmatter))).toBe(title);
  });

  it.each([
    ["empty quotes", page('title: ""')],
    ["blank quotes", page('title: "   "')],
    ["blank", page("title:   ")],
    ["mismatched quotes", page("title: \"XP Bar'")],
    ["one quote", page('title: "XP Bar')],
    ["no title", page("description: x")],
    [
      "empty frontmatter, title after a rule",
      "---\n---\n\n---\ntitle: X\n---\n",
    ],
    ["no frontmatter", "title: X\n"],
    ["no closing fence", "---\ntitle: X\n"],
  ])("throws on %s", (_, text) => {
    expect(() => frontmatterTitle(text)).toThrow("no valid frontmatter title");
  });
});
