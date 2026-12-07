import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  expandDocSource,
  expandLeafBody,
  resolveBlockGridCards,
  resolveCategoryShowcase,
} from "./expand-doc-source";

const DOCS_DIR = join(process.cwd(), "content/docs");
const INTERNAL_FM = /^(?:registry|install|imports|card):/m;
const MDX_EXT = /\.mdx$/;
const CARD_LINE = /^card:/m;
const EXCLUDE_ATTR = /\bexclude="([^"]+)"/;
const INSTALL_FALSE = /^install:\s*false$/m;

const tempDirs: string[] = [];

function makeTempDocs(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), "expand-doc-source-"));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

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
    expect(expanded).toBe(
      [
        "",
        'import { Button } from "@/components/ui/8bit/button";',
        'import CopyCommandButton from "@/components/copy-command-button";',
        'import InstallationCommands from "@/components/installation-commands";',
        'import ComponentPreview from "@/components/component-preview";',
        "",
        '<div className="flex flex-col md:flex-row items-center justify-end gap-2 mb-2">',
        "  <CopyCommandButton",
        '    copyCommand="pnpm dlx shadcn@latest add @8bitcn/button"',
        '    command="pnpm dlx shadcn@latest add @8bitcn/button"',
        "  />",
        "</div>",
        "",
        '<ComponentPreview title="Button" name="button">',
        "  <Button>Click</Button>",
        "</ComponentPreview>",
        "",
        "## Installation",
        "",
        "---",
        "",
        '<InstallationCommands packageName="button" />',
        "",
        "## Usage",
      ].join("\n")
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

describe("BlockGrid and CategoryShowcase resolution", () => {
  it("uses natural sort so hero2 comes before hero10", () => {
    const dir = makeTempDocs({
      "blocks/hero/hero1.mdx": "---\ntitle: Hero 1\ncard: One\n---\n",
      "blocks/hero/hero2.mdx": "---\ntitle: Hero 2\ncard: Two\n---\n",
      "blocks/hero/hero10.mdx": "---\ntitle: Hero 10\ncard: Ten\n---\n",
    });

    const cards = resolveBlockGridCards({ dir: "blocks/hero" }, dir);
    expect(cards.map((c) => c.href)).toEqual([
      "/docs/blocks/hero/hero1",
      "/docs/blocks/hero/hero2",
      "/docs/blocks/hero/hero10",
    ]);

    const showcase = resolveCategoryShowcase({ dir: "blocks/hero" }, dir);
    expect(showcase.items.map((i) => i.name)).toEqual([
      "hero1",
      "hero2",
      "hero10",
    ]);
  });

  it("throws loudly when a leaf under a BlockGrid lacks card frontmatter", () => {
    const dir = makeTempDocs({
      "components/a.mdx": "---\ntitle: A\ncard: Alpha\n---\n",
      "components/b.mdx": "---\ntitle: B\n---\n",
    });

    expect(() => resolveBlockGridCards({ dir: "components" }, dir)).toThrow(
      'Missing "card:" frontmatter in content/docs/components/b.mdx'
    );

    expect(
      resolveBlockGridCards({ dir: "components", exclude: "b" }, dir)
    ).toHaveLength(1);
  });

  it("expands BlockGrid (inline/multiline + tail) and CategoryShowcase (U-alias + importOrder + fullPageHref) byte-identically", () => {
    const dir = makeTempDocs({
      "blocks/demo/demo1.mdx": [
        "---",
        "title: Demo One",
        "card: Short | First blurb",
        "---",
        "",
        'import Udemo1 from "@/components/ui/8bit/blocks/demo1";',
        "",
        '<ComponentPreview title="Ignored" name="demo1">',
        "  <Udemo1 />",
        "</ComponentPreview>",
      ].join("\n"),
      "blocks/demo/demo2.mdx": [
        "---",
        "title: Demo Two",
        "card: xs:Second blurb",
        "---",
        "",
        'import Demo2 from "@/components/ui/8bit/blocks/demo2";',
        "",
        '<ComponentPreview fullPageHref="/blocks/demo2" title="Full Demo Two" name="demo2">',
        '  <Demo2 className="min-h-[640px]" />',
        "</ComponentPreview>",
      ].join("\n"),
    });

    const gridRaw =
      '---\ntitle: Index\n---\n\n<BlockGrid dir="blocks/demo" format="inline" />\n';
    expect(expandDocSource(gridRaw, "blocks/demo/index", dir)).toBe(
      [
        "---",
        "title: Index",
        "---",
        "",
        '<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 my-6">',
        '  <a href="/docs/blocks/demo/demo1" className="block p-4 border-2 border-border hover:border-primary hover:bg-accent/50 transition-colors"><h4 className="font-bold mb-1">Short</h4><p className="text-sm text-muted-foreground">First blurb</p></a>',
        '  <a href="/docs/blocks/demo/demo2" className="block p-4 border-2 border-border hover:border-primary hover:bg-accent/50 transition-colors"><h4 className="font-bold mb-1">Demo Two</h4><p className="text-xs text-muted-foreground">Second blurb</p></a>',
        "</div>",
        "",
      ].join("\n")
    );

    const showcaseRaw =
      '---\ntitle: Demo\n---\n\n<CategoryShowcase dir="blocks/demo" importOrder="demo2,demo1" />\n';
    expect(expandDocSource(showcaseRaw, "blocks/demo/index", dir)).toBe(
      [
        "---",
        "title: Demo",
        "---",
        "",
        'import CopyCommandButton from "@/components/copy-command-button";',
        'import ComponentPreview from "@/components/component-preview";',
        'import Demo2 from "@/components/ui/8bit/blocks/demo2";',
        'import Demo1 from "@/components/ui/8bit/blocks/demo1";',
        "",
        '<div className="flex flex-col md:flex-row items-center justify-end gap-2 mb-2">',
        "  <CopyCommandButton",
        '    copyCommand="pnpm dlx shadcn@latest add @8bitcn/demo1"',
        '    command="pnpm dlx shadcn@latest add @8bitcn/demo1"',
        "  />",
        "</div>",
        "",
        '<ComponentPreview title="Short" name="demo1">',
        "  <Demo1 />",
        "</ComponentPreview>",
        "",
        '<div className="mt-10 mb-2 flex flex-col items-center justify-end gap-2 md:flex-row">',
        "  <CopyCommandButton",
        '    copyCommand="pnpm dlx shadcn@latest add @8bitcn/demo2"',
        '    command="pnpm dlx shadcn@latest add @8bitcn/demo2"',
        "  />",
        "</div>",
        "",
        "<ComponentPreview",
        '  fullPageHref="/blocks/demo2"',
        '  title="Full Demo Two"',
        '  name="demo2"',
        ">",
        '  <Demo2 className="min-h-[640px]" />',
        "</ComponentPreview>",
        "",
      ].join("\n")
    );
  });
});

describe("expandDocSource on repo docs", () => {
  it("resolves every non-excluded component card and category showcase", () => {
    const indexRaw = readFileSync(
      join(DOCS_DIR, "components/index.mdx"),
      "utf8"
    );
    const excluded = new Set(
      (EXCLUDE_ATTR.exec(indexRaw)?.[1] ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    );
    const componentLeaves = readdirSync(join(DOCS_DIR, "components"))
      .filter((f) => MDX_EXT.test(f) && f !== "index.mdx")
      .map((f) => f.replace(MDX_EXT, ""));
    const expectedCount = componentLeaves.filter((slug) => {
      if (excluded.has(slug)) {
        return false;
      }
      const raw = readFileSync(
        join(DOCS_DIR, `components/${slug}.mdx`),
        "utf8"
      );
      return CARD_LINE.test(raw);
    }).length;

    const componentCards = resolveBlockGridCards(
      { dir: "components", exclude: [...excluded].join(",") },
      DOCS_DIR
    );
    expect(componentCards.length).toBe(expectedCount);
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

  it("expands all 145 docs MDX files cleanly and idempotently with no leftover tags or internal frontmatter", () => {
    const files = readdirSync(DOCS_DIR, { recursive: true })
      .map(String)
      .filter((file) => file.endsWith(".mdx"))
      .sort();

    expect(files.length).toBeGreaterThan(100);
    for (const rel of files) {
      const docPath = rel.replace(MDX_EXT, "");
      const raw = readFileSync(join(DOCS_DIR, rel), "utf8");
      const expanded = expandDocSource(raw, docPath, DOCS_DIR);
      const fmEnd = expanded.indexOf("\n---\n", 4);
      const fm = fmEnd === -1 ? "" : expanded.slice(0, fmEnd);
      expect(fm, rel).not.toMatch(INTERNAL_FM);
      expect(expanded, rel).not.toContain("<BlockGrid");
      expect(expanded, rel).not.toContain("<CategoryShowcase");
      // Idempotence: expanding already-expanded standalone MDX is a byte-for-byte no-op
      // (pages with `install: false` intentionally suppress Installation only when that flag is present).
      if (!INSTALL_FALSE.test(raw)) {
        expect(expandDocSource(expanded, docPath, DOCS_DIR), rel).toBe(
          expanded
        );
      }
    }
  });
});
