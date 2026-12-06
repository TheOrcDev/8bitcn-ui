// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { afterAll, describe, expect, it } from "vitest";

import {
  docPathFor,
  moduleName,
  previewModules,
  remarkLazyPreviews,
  stripFrontmatter,
} from "@/lib/component-previews.mjs";

const require = createRequire(import.meta.url);
const fromFumadocs = createRequire(
  require.resolve("fumadocs-mdx/package.json")
);
const { compile, createProcessor } = await import(
  pathToFileURL(fromFumadocs.resolve("@mdx-js/mdx")).href
);

const root = mkdtempSync(join(tmpdir(), "previews-"));
afterAll(() => rmSync(root, { force: true, recursive: true }));

const PAGE = `---
title: Demo
---

import { Button } from "@/components/ui/8bit/button";
import { Unused } from "@/components/unused";
import CopyCommandButton from "@/components/copy-command-button";
import ComponentPreview from "@/components/component-preview";

<CopyCommandButton command="pnpm dlx shadcn@latest add @8bitcn/button" />

<ComponentPreview title="One" name="button">
  <Button>Button</Button>
</ComponentPreview>

<div>
  <ComponentPreview title="Two" name="button">
    <Button variant="outline">
      Two lines of
      text
    </Button>
  </ComponentPreview>
</div>
`;

describe("component previews", () => {
  it("names previews by page and position", () => {
    expect(
      docPathFor(root, join(root, "content/docs/components/button.mdx"))
    ).toBe("components/button");
    expect(docPathFor(root, join(root, "app/page.mdx"))).toBeNull();
    expect(moduleName("components/button#1")).toBe("components--button--1");
  });

  it("keeps line numbers when it strips frontmatter", () => {
    const stripped = stripFrontmatter(PAGE);
    expect(stripped.split("\n").length).toBe(PAGE.split("\n").length);
    expect(stripped.startsWith("\n\n\n\n")).toBe(true);
  });

  it("compiles each preview body with only the imports it uses", async () => {
    const source = stripFrontmatter(PAGE);
    const modules = await previewModules({
      docPath: "components/demo",
      root: process.cwd(),
      source,
      tree: createProcessor().parse(source),
    });
    expect(modules.map((m) => m.id)).toEqual([
      "components/demo#0",
      "components/demo#1",
    ]);
    const [first, second] = modules.map((m) => m.code);
    expect(first).toContain(
      'import {Button} from "@/components/ui/8bit/button"'
    );
    expect(first).not.toContain("Unused");
    expect(first).not.toContain("@/components/copy-command-button");
    expect(first).not.toContain("@/components/component-preview");
    // Markdown inside JSX stays markdown: a paragraph, rendered as on the page.
    expect(second).toContain("_components.p");
  });

  it("swaps preview bodies for ids and drops their imports from the page", async () => {
    const file = {
      path: join(root, "content/docs/components/demo.mdx"),
      value: stripFrontmatter(PAGE),
    };
    const out = String(
      await compile(file, {
        outputFormat: "program",
        remarkPlugins: [[remarkLazyPreviews, { root }]],
      })
    );
    expect(out).toContain('previewId: "components/demo#0"');
    expect(out).toContain('previewId: "components/demo#1"');
    expect(out).toContain("@/components/copy-command-button");
    expect(out).toContain("@/components/component-preview");
    expect(out).not.toContain("@/components/ui/8bit/button");
    expect(out).not.toContain("@/components/unused");

    const index = readFileSync(join(root, "previews/index.ts"), "utf8");
    expect(index).toContain(
      '"components/demo#1": () => import("./components--demo--1")'
    );
    const server = readFileSync(join(root, "previews/server.ts"), "utf8");
    expect(server).toContain('import * as m0 from "./components--demo--0"');
    expect(
      readFileSync(join(root, "previews/components--demo--0.js"), "utf8")
    ).toContain("GeneratedPreview");
  });
});
