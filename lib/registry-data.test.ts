import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import usage from "@/docs/agent-guide/usage.json";
import pkg from "@/package.json";
import registry from "@/registry.json";

// registry.json is edited by hand. These are the rules its items follow, so
// an edit that forgets one fails here (lib/registry-imports.test.ts covers
// the files and packages an item's imports need).

interface Item {
  css?: Record<string, unknown>;
  dependencies?: string[];
  docs?: string;
  files: { path: string; target?: string; type: string }[];
  name: string;
}

const items = registry.items as Item[];
const UI_SDK_IMPORT = /from\s+["']@ui-sdk\/(?:react|core)[/"']/;
const UI_SDK_PACKAGES = ["@ui-sdk/react", "@ui-sdk/core"] as const;
const LAYER_CSS = {
  "@layer ui-sdk": {},
  '@import "@ui-sdk/core/layer.css"': {},
};
const RETRO_CSS = "components/ui/8bit/styles/retro.css";
const FONT_DOCS =
  'retro.css no longer loads the "Press Start 2P" font: load it in your app (next/font/google with variable "--font-press-start-2p", or a Google Fonts <link>).';
const GUIDE = {
  path: "docs/agent-guide/AGENTS.md",
  type: "registry:file",
  target: "components/ui/8bit/AGENTS.md",
};
const LINE_BREAK_INDENT = /\n\s*/g;
const components = usage.components as Record<string, { use: string }>;
const componentPath = (name: string) => `components/ui/8bit/${name}.tsx`;
const headered = new Set(Object.keys(components).map(componentPath));

function source(path: string) {
  const full = join(process.cwd(), path);
  return existsSync(full) ? readFileSync(full, "utf8") : "";
}

describe("registry.json items", () => {
  it("list every file they ship, under a unique name", () => {
    const names = items.map((item) => item.name);
    expect(new Set(names).size).toBe(names.length);
    for (const item of items) {
      for (const file of item.files) {
        expect(existsSync(join(process.cwd(), file.path)), file.path).toBe(
          true
        );
      }
    }
  });

  it("set up UI SDK, at the repo's version, exactly when a file imports it", () => {
    const pinned = UI_SDK_PACKAGES.map(
      (name) => `${name}@${pkg.dependencies[name]}`
    );
    for (const item of items) {
      const uiSdk = item.files.some((file) =>
        UI_SDK_IMPORT.test(source(file.path))
      );
      const listed = (item.dependencies ?? []).filter((spec) =>
        UI_SDK_PACKAGES.some(
          (name) => spec === name || spec.startsWith(`${name}@`)
        )
      );
      expect(listed, item.name).toEqual(uiSdk ? pinned : []);
      expect(item.css, item.name).toEqual(uiSdk ? LAYER_CSS : undefined);
    }
  });

  it("print the usage example, or the font note, after install", () => {
    for (const item of items) {
      const entry = components[item.name];
      if (
        entry &&
        item.files.some((f) => f.path === componentPath(item.name))
      ) {
        const example = entry.use.replace(LINE_BREAK_INDENT, " ").trim();
        expect(item.docs).toBe(`@/components/ui/8bit/${item.name}: ${example}`);
      } else if (item.files.some((f) => f.path === RETRO_CSS)) {
        expect(item.docs, item.name).toContain(FONT_DOCS);
      }
    }
  });

  it("ship the agent guide with every component that has a usage header", () => {
    for (const item of items) {
      const guide = item.files.filter((file) => file.path === GUIDE.path);
      const expected =
        item.name === "agent-guide" ||
        item.files.some((file) => headered.has(file.path));
      expect(guide, item.name).toEqual(expected ? [GUIDE] : []);
    }
  });

  it("install every file a usage example imports, as its own item", () => {
    const usage = components as Record<string, { also?: string[] }>;
    for (const [name, entry] of Object.entries(usage)) {
      for (const other of [name, ...(entry.also ?? [])]) {
        const own = items.find((item) => item.name === other);
        expect(
          own?.files.some((file) => file.path === componentPath(other)),
          `${name} → ${other}`
        ).toBe(true);
      }
    }
  });
});
