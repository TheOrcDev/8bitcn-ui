import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loader } from "fumadocs-core/source";
import { describe, expect, it } from "vitest";

import { navComponents, navItemsJson, OUT } from "./nav-items.mjs";

const DOCS = join(process.cwd(), "content/docs/components");

describe("mobile nav components", () => {
  it("config/nav-items.generated.json is up to date (run node scripts/nav-items.mjs)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(navItemsJson());
  });

  it("lists every component page once, in the docs sidebar's order", () => {
    // The sidebar is Fumadocs' page tree of content/docs with no meta.json.
    const { pageTree } = loader({
      baseUrl: "/docs",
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
