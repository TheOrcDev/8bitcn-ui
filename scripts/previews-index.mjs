#!/usr/bin/env node
// Writes previews/: one module per <ComponentPreview> body in content/docs,
// plus previews/index.ts and previews/server.ts (see lib/component-previews.mjs).
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";

import {
  loadMdx,
  OUT_DIR,
  previewModules,
  stripFrontmatter,
  writeIfChanged,
  writePreviewIndex,
} from "../lib/component-previews.mjs";
import { listMdxDocs, ROOT } from "./lib/helpers.mjs";

const { createProcessor } = await loadMdx(ROOT);
const processor = createProcessor();
const outDir = join(ROOT, OUT_DIR);
const written = new Set(["index.ts", "server.ts"]);
const ids = [];

for (const { docPath, file } of listMdxDocs(ROOT)) {
  const source = stripFrontmatter(readFileSync(file, "utf8"));
  for (const { id, file: name, code } of await previewModules({
    docPath,
    root: ROOT,
    source,
    tree: processor.parse(source),
  })) {
    writeIfChanged(join(outDir, name), code);
    written.add(name);
    ids.push(id);
  }
}

ids.sort();
writePreviewIndex(ROOT, ids);

// Remove modules of previews that no longer exist.
for (const name of readdirSync(outDir)) {
  if (!written.has(name)) {
    rmSync(join(outDir, name));
  }
}
console.log(`previews: indexed ${ids.length} preview(s)`);
