import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  asChildKinds,
  importSources,
  needsVerbatimAsChild,
  styleSafeItem,
} from "@/lib/style-safe-item";
import { withoutUsageHeader } from "@/lib/usage-header";
import registry from "@/registry.json";

const ALIAS_IMPORT = /from\s+["']@\/([^"']+)["']/g;
const ANY_ALIAS_IMPORT = /(?:from\s+|import\s*\(?\s*)["']@\//;
const EXTENSION = /\.[^./]+$/;
const SOURCE = /\.(?:tsx?|jsx?)$/;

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
        files.flatMap((entry) =>
          [entry.path, entry.target ?? entry.path].map((path) =>
            path.replace(EXTENSION, "")
          )
        )
      );
      for (const entry of files) {
        // The usage header's example imports are text, not imports.
        const code = withoutUsageHeader(entry.content);
        for (const match of code.matchAll(ALIAS_IMPORT)) {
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

  it("treats a shadcn part path the item ships as its own file", () => {
    const content =
      'import { SidebarMenuButton } from "@/components/ui/sidebar";\n<SidebarMenuButton asChild><a /></SidebarMenuButton>';

    expect(needsVerbatimAsChild(content, () => true)).toBe(true);
    expect(needsVerbatimAsChild(content, () => false)).toBe(false);
  });

  it("finds asChild after props that contain >", () => {
    expect(
      needsVerbatimAsChild(
        'import { Button } from "@/components/ui/8bit/button";\n<Button onClick={() => go(a > b)} asChild><a /></Button>'
      )
    ).toBe(true);
    expect(
      needsVerbatimAsChild(
        'import { List } from "@/components/ui/8bit/list";\n<List<Item> asChild><a /></List>'
      )
    ).toBe(true);
  });

  it("ignores asChild in strings and types", () => {
    expect(
      needsVerbatimAsChild(
        'import type { ButtonProps } from "@/components/ui/8bit/button";\ntype P = Omit<ButtonProps, "asChild">;\n<Button title="asChild" />'
      )
    ).toBe(false);
  });

  it("reads namespace and default-plus-named imports", () => {
    const sources = importSources(
      'import * as Dialog from "@/components/ui/dialog";\nimport Menu, { type MenuItem, Part as Piece } from "@/components/ui/menu";'
    );

    expect(sources.get("Dialog")).toBe("@/components/ui/dialog");
    expect(sources.get("Menu")).toBe("@/components/ui/menu");
    expect(sources.get("MenuItem")).toBe("@/components/ui/menu");
    expect(sources.get("Piece")).toBe("@/components/ui/menu");
    expect(
      needsVerbatimAsChild(
        'import * as Dialog from "@/components/ui/dialog";\n<Dialog.Trigger asChild><a /></Dialog.Trigger>'
      )
    ).toBe(false);
  });

  it("imports a shipped file by its target, not only its path", () => {
    const item = styleSafeItem({
      files: [
        {
          path: "components/ui/8bit/legacy/carousel.tsx",
          target: "components/ui/8bit/carousel.tsx",
          type: "registry:file",
          content: 'import { Button } from "@/components/ui/8bit/button";',
        },
        {
          path: "components/ui/8bit/legacy/button.tsx",
          target: "components/ui/8bit/button.tsx",
          type: "registry:file",
          content: "export const Button = 1;",
        },
      ],
    });

    expect(item.files[0].content).toBe('import { Button } from "./button";');
  });

  it("serves every alias import of a registry:file file as a relative path", () => {
    for (const item of uiSdkItems) {
      for (const entry of served(item.name).files) {
        if (entry.type === "registry:file") {
          expect(entry.content, `${item.name}: ${entry.target}`).not.toMatch(
            ANY_ALIAS_IMPORT
          );
        }
      }
    }
    expect(
      file("hero1", "components/ui/8bit/blocks/hero1.tsx").content
    ).toContain('from "../../../../lib/utils"');
  });

  it("keeps @/lib/utils where the CLI maps it to the project's alias", () => {
    const card = file("card", "components/ui/8bit/card.tsx");

    expect(card.type).not.toBe("registry:file");
    expect(card.content).toContain('from "@/lib/utils"');
  });

  it("never mixes both kinds of asChild in one file", () => {
    for (const item of registry.items) {
      const shipped = new Set(
        (item.files ?? []).flatMap((entry) =>
          [entry.path, entry.target ?? entry.path].map((path) =>
            path.replace(EXTENSION, "")
          )
        )
      );
      const isShipped = (specifier: string) =>
        shipped.has(specifier.replace("@/", ""));
      for (const entry of item.files ?? []) {
        if (!SOURCE.test(entry.path)) {
          continue;
        }
        const content = readFileSync(join(process.cwd(), entry.path), "utf8");
        const { kept, shadcn } = asChildKinds(content, isShipped);
        expect(
          kept.length > 0 && shadcn.length > 0,
          `${item.name}: ${entry.path} passes asChild to ${kept.join(", ")} (kept) and ${shadcn.join(", ")} (shadcn)`
        ).toBe(false);
      }
    }
  });

  it("never ships a shadcn part it also installs as a dependency", () => {
    for (const item of registry.items) {
      for (const dependency of item.registryDependencies ?? []) {
        expect(
          (item.files ?? []).map((entry) => entry.target ?? entry.path),
          `${item.name} ships components/ui/${dependency}.tsx`
        ).not.toContain(`components/ui/${dependency}.tsx`);
      }
    }
  });
});
