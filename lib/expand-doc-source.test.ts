import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  expandDocSource,
  expandLeafBody,
  resolveBlockGridCards,
  resolveCategoryShowcase,
} from "./expand-doc-source";

const DOCS_DIR = join(process.cwd(), "content/docs");
const INTERNAL_FM = /^(?:registry|install|imports|card):/m;
const MDX_EXT = /\.mdx$/;

describe("expandLeafBody", () => {
  it("injects copy header, Installation before Usage, and bottom boilerplate imports", () => {
    const body = [
      "",
      'import { Button } from "@/components/ui/8bit/button";',
      "",
      '<ComponentPreview title="Button" name="button">',
      "  <Button>Click</Button>",
      "</ComponentPreview>",
      "",
      "## Usage",
    ].join("\n");

    const expanded = expandLeafBody(body, "components/button", {});
    expect(expanded).toContain(
      'import CopyCommandButton from "@/components/copy-command-button";'
    );
    expect(expanded).toContain(
      'import InstallationCommands from "@/components/installation-commands";'
    );
    expect(expanded).toContain(
      'import ComponentPreview from "@/components/component-preview";'
    );
    expect(expanded).toContain("pnpm dlx shadcn@latest add @8bitcn/button");
    expect(expanded).toContain('<InstallationCommands packageName="button" />');
    expect(expanded.indexOf("## Installation")).toBeLessThan(
      expanded.indexOf("## Usage")
    );
  });

  it("honors registry override, imports: top, and install: false", () => {
    const body = [
      "",
      'import { Demo } from "@/components/demo";',
      "",
      '<ComponentPreview title="Demo" name="demo"><Demo /></ComponentPreview>',
      "",
      "## Usage",
    ].join("\n");

    const expanded = expandLeafBody(body, "blocks/calendar/calendar-block", {
      registry: "calendar",
      imports: "top",
      install: false,
    });
    expect(expanded).toContain("pnpm dlx shadcn@latest add @8bitcn/calendar");
    expect(expanded).not.toContain("## Installation");
    expect(expanded.indexOf("CopyCommandButton")).toBeLessThan(
      expanded.indexOf('from "@/components/demo"')
    );
  });
});

describe("expandDocSource on repo docs", () => {
  it("resolves component grid cards and category showcases", () => {
    const componentCards = resolveBlockGridCards(
      { dir: "components" },
      DOCS_DIR
    );
    expect(componentCards.length).toBe(55);
    expect(componentCards[0]?.href).toBe("/docs/components/accordion");

    const advanced = resolveCategoryShowcase(
      { dir: "blocks/advanced" },
      DOCS_DIR
    );
    expect(advanced.items.map((item) => item.previewId)).toEqual([
      "blocks/advanced/advanced1#0",
      "blocks/advanced/advanced2#0",
      "blocks/advanced/advanced3#0",
    ]);
  });

  it("expands every docs MDX file cleanly with no leftover tags or internal frontmatter", () => {
    const files = readdirSync(DOCS_DIR, { recursive: true })
      .map(String)
      .filter((file) => file.endsWith(".mdx"))
      .sort();

    expect(files.length).toBeGreaterThan(100);
    for (const rel of files) {
      const raw = readFileSync(join(DOCS_DIR, rel), "utf8");
      const expanded = expandDocSource(raw, rel.replace(MDX_EXT, ""), DOCS_DIR);
      const fmEnd = expanded.indexOf("\n---\n", 4);
      const fm = fmEnd === -1 ? "" : expanded.slice(0, fmEnd);
      expect(fm, rel).not.toMatch(INTERNAL_FM);
      expect(expanded, rel).not.toContain("<BlockGrid");
      expect(expanded, rel).not.toContain("<CategoryShowcase");
    }
  });
});
