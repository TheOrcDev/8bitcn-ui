import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { needsVerbatimAsChild, styleSafeItem } from "@/lib/style-safe-item";
import registry from "@/registry.json";

const ALIAS_IMPORT = /from\s+["']@\/([^"']+)["']/g;
const EXTENSION = /\.[^./]+$/;

function served(name: string) {
  const item = registry.items.find((entry) => entry.name === name);
  if (!item) {
    throw new Error(`registry.json has no ${name}`);
  }
  return styleSafeItem({
    ...item,
    files: (item.files ?? []).map((file) => ({
      ...file,
      content: readFileSync(join(process.cwd(), file.path), "utf8"),
    })),
  });
}

function file(name: string, target: string) {
  const found = served(name).files.find((entry) => entry.target === target);
  if (!found) {
    throw new Error(`${name} ships no ${target}`);
  }
  return found;
}

const uiSdkItems = registry.items.filter(
  (item) => !item.name.startsWith("legacy-")
);

describe("styleSafeItem", () => {
  it("imports the sidebar primitive by a relative path the CLI keeps", () => {
    const block = file("sidebar", "components/ui/8bit/blocks/sidebar.tsx");

    expect(block.content).toContain('from "../primitives/sidebar"');
    expect(block.content).not.toContain("@/components/ui/8bit/primitives");
  });

  it("leaves no alias import of a file the item ships", () => {
    for (const item of uiSdkItems) {
      const { files } = served(item.name);
      const shipped = new Set(
        files.map((entry) => entry.path.replace(EXTENSION, ""))
      );
      for (const entry of files) {
        for (const match of entry.content.matchAll(ALIAS_IMPORT)) {
          expect(
            shipped.has(match[1].replace(EXTENSION, "")),
            `${item.name}: ${entry.target} imports @/${match[1]}`
          ).toBe(false);
        }
      }
    }
  });

  it("serves asChild on 8bit components as written", () => {
    const hero = file("hero1", "components/ui/8bit/blocks/hero1.tsx");

    expect(hero.type).toBe("registry:file");
    expect(hero.content).toContain("asChild");
  });

  it("lets the CLI adapt asChild on shadcn's own parts", () => {
    expect(
      file("sidebar", "components/ui/8bit/blocks/sidebar.tsx").type
    ).not.toBe("registry:file");
    expect(file("dashboard-01", "app/dashboard/page.tsx").type).not.toBe(
      "registry:file"
    );
  });

  it("keeps files without asChild as they were", () => {
    const original = registry.items
      .find((item) => item.name === "card")
      ?.files.find((entry) => entry.path === "components/ui/8bit/card.tsx");

    expect(file("card", "components/ui/8bit/card.tsx").type).toBe(
      original?.type
    );
  });

  it("keeps the @tanstack/react-table range from dashboard-01's patch", () => {
    expect(served("dashboard-01").dependencies).toContain(
      "@tanstack/react-table@^8.21.3"
    );
  });

  it("tells 8bit asChild from shadcn asChild", () => {
    expect(
      needsVerbatimAsChild(
        'import { Button } from "@/components/ui/8bit/button";\n<Button asChild><a /></Button>'
      )
    ).toBe(true);
    expect(
      needsVerbatimAsChild(
        'import { SidebarMenuButton } from "@/components/ui/sidebar";\n<SidebarMenuButton asChild><a /></SidebarMenuButton>'
      )
    ).toBe(false);
    expect(needsVerbatimAsChild("<div />")).toBe(false);
  });
});
