#!/usr/bin/env node
// Writes previews/: one module per <ComponentPreview> body in content/docs,
// plus previews/index.ts, the `id → import()` map the docs load them through
// (see lib/component-previews.mjs). The folder is git-ignored and regenerated
// before dev, build and test; during dev the MDX compiler keeps it current.
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  DOCS_DIR,
  docPathFor,
  indexModuleCode,
  OUT_DIR,
  previewModules,
  serverModuleCode,
  stripFrontmatter,
  writeIfChanged,
} from "../lib/component-previews.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// fumadocs-mdx compiles the docs with @mdx-js/mdx; parse with the same one.
const require = createRequire(import.meta.url);
const fromFumadocs = createRequire(
  require.resolve("fumadocs-mdx/package.json")
);
const { createProcessor } = await import(
  pathToFileURL(fromFumadocs.resolve("@mdx-js/mdx")).href
);
const processor = createProcessor();

const files = readdirSync(join(root, DOCS_DIR), { recursive: true })
  .map(String)
  .filter((file) => file.endsWith(".mdx"))
  .sort();

const outDir = join(root, OUT_DIR);
const written = new Set(["index.ts", "server.ts"]);
const ids = [];
for (const file of files) {
  const path = join(root, DOCS_DIR, file);
  const source = stripFrontmatter(readFileSync(path, "utf8"));
  const docPath = docPathFor(root, path);
  const tree = processor.parse(source);
  for (const { id, file: name, code } of await previewModules({
    docPath,
    root,
    source,
    tree,
  })) {
    writeIfChanged(join(outDir, name), code);
    written.add(name);
    ids.push(id);
  }
}
ids.sort();
writeIfChanged(join(outDir, "index.ts"), indexModuleCode(ids));
writeIfChanged(join(outDir, "server.ts"), serverModuleCode(ids));

// Remove modules of previews that no longer exist.
for (const name of readdirSync(outDir)) {
  if (!written.has(name)) {
    rmSync(join(outDir, name));
  }
}
console.log(`previews: indexed ${ids.length} preview(s)`);
