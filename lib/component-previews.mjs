// Lazy ComponentPreview chunks for the docs.
//
// The docs catch-all route compiles every MDX page into one server graph, so
// every client component an MDX file imports used to become a client
// reference of every docs page (a Button page shipped recharts, zod, the data
// table...). Instead, each <ComponentPreview> body is written to its own
// module in previews/ and loaded through a generated `id → import()` map:
//
// - remarkLazyPreviews (MDX compile, source.config.ts) replaces the preview's
//   children with a `previewId` prop and drops the imports only they used, so
//   the page's server graph no longer references them.
// - scripts/previews-index.mjs (pre-dev/build/test) writes every module and the
//   map, previews/index.ts. The remark plugin keeps them current in dev.
//
// Each module is the preview's MDX compiled on its own (see previewModuleCode).
// Plain JS so both Node scripts and source.config.ts can import it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, isAbsolute, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

export const PREVIEW_COMPONENT = "ComponentPreview";
export const DOCS_DIR = "content/docs";
export const OUT_DIR = "previews";

const FRONTMATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/;
const MDX_EXTENSION = /\.mdx$/;
const IDENTIFIER_CHARS = /[A-Za-z0-9_$]/;
const INDEX_ENTRY = /^ {2}"([^"]+)": \(\) => import/gm;

/** Frontmatter swapped for blank lines, as fumadocs-mdx compiles it. */
export function stripFrontmatter(source) {
  const match = source.match(FRONTMATTER);
  return match
    ? "\n".repeat(match[0].split("\n").length - 1) +
        source.slice(match[0].length)
    : source;
}

/** `content/docs/components/button.mdx` → `components/button`. */
export function docPathFor(root, filePath) {
  const absolute = isAbsolute(filePath) ? filePath : join(root, filePath);
  const rel = relative(join(root, DOCS_DIR), absolute);
  if (rel.startsWith("..") || !MDX_EXTENSION.test(rel)) {
    return null;
  }
  return rel.split(sep).join("/").replace(MDX_EXTENSION, "");
}

export function previewId(docPath, index) {
  return `${docPath}#${index}`;
}

export function moduleName(id) {
  return id.replaceAll("/", "--").replace("#", "--");
}

function isJsxElement(node) {
  return node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement";
}

function isPreview(node) {
  return isJsxElement(node) && node.name === PREVIEW_COMPONENT;
}

/** ComponentPreview nodes in document order, with their parents. */
export function findPreviews(tree) {
  const found = [];
  const walk = (node) => {
    for (const child of node.children ?? []) {
      if (isPreview(child)) {
        found.push(child);
      } else {
        walk(child);
      }
    }
  };
  walk(tree);
  return found;
}

/** Import declarations of the MDX file's ESM blocks. */
export function collectImports(tree) {
  const imports = [];
  for (const node of tree.children) {
    if (node.type !== "mdxjsEsm") {
      continue;
    }
    for (const statement of node.data?.estree?.body ?? []) {
      if (statement.type === "ImportDeclaration") {
        imports.push(statement);
      }
    }
  }
  return imports;
}

function specifierCode(declaration, specifiers) {
  const from = JSON.stringify(declaration.source.value);
  const defaults = specifiers.find((s) => s.type === "ImportDefaultSpecifier");
  const namespace = specifiers.find(
    (s) => s.type === "ImportNamespaceSpecifier"
  );
  const named = specifiers
    .filter((s) => s.type === "ImportSpecifier")
    .map((s) => {
      const imported = s.imported.name ?? s.imported.value;
      return imported === s.local.name
        ? imported
        : `${imported} as ${s.local.name}`;
    });
  const parts = [];
  if (defaults) {
    parts.push(defaults.local.name);
  }
  if (namespace) {
    parts.push(`* as ${namespace.local.name}`);
  }
  if (named.length > 0) {
    parts.push(`{ ${named.join(", ")} }`);
  }
  return `import ${parts.join(", ")} from ${from};`;
}

/** Whole-word occurrence of an identifier in code. */
function mentions(code, name) {
  let index = code.indexOf(name);
  while (index !== -1) {
    const before = code[index - 1];
    const after = code[index + name.length];
    if (
      !(
        (before && IDENTIFIER_CHARS.test(before)) ||
        (after && IDENTIFIER_CHARS.test(after))
      )
    ) {
      return true;
    }
    index = code.indexOf(name, index + 1);
  }
  return false;
}

let mdxTools;

/** fumadocs-mdx's own @mdx-js/mdx and remark-gfm, so output matches the docs. */
export function loadMdx(root) {
  mdxTools ??= (async () => {
    const require = createRequire(join(root, "package.json"));
    const fromFumadocs = createRequire(
      require.resolve("fumadocs-mdx/package.json")
    );
    const [{ compile, createProcessor }, { remarkGfm }] = await Promise.all([
      import(pathToFileURL(fromFumadocs.resolve("@mdx-js/mdx")).href),
      import(pathToFileURL(require.resolve("fumadocs-core/mdx-plugins")).href),
    ]);
    return {
      compile: (value) =>
        compile(value, {
          development: false,
          outputFormat: "program",
          remarkPlugins: [remarkGfm],
        }),
      createProcessor,
    };
  })();
  return mdxTools;
}

/**
 * Module that renders one preview's children. The <ComponentPreview> element
 * is compiled with MDX as written, so markdown inside it (paragraphs) renders
 * exactly as on the page; ComponentPreview itself becomes a passthrough.
 */
export async function previewModuleCode({ docPath, imports, element, root }) {
  const used = [];
  for (const declaration of imports) {
    const specifiers = declaration.specifiers.filter(
      (s) =>
        s.local.name !== PREVIEW_COMPONENT && mentions(element, s.local.name)
    );
    if (specifiers.length > 0) {
      used.push(specifierCode(declaration, specifiers));
    }
  }
  const { compile } = await loadMdx(root);
  const compiled = String(
    await compile(`${used.join("\n")}\n\n${element}\n`)
  ).replace("export default function MDXContent(", "function MDXContent(");
  return [
    `// Generated from ${DOCS_DIR}/${docPath}.mdx by lib/component-previews.mjs. Do not edit; this folder is git-ignored.`,
    "// @ts-nocheck",
    'import { jsx as __jsx } from "react/jsx-runtime";',
    'import { MdxParagraph as __p } from "@/components/mdx-paragraph";',
    'import { applyPreviewDemoHeading as __demote } from "@/lib/preview-demo-heading";',
    compiled.trim(),
    "",
    "const __keep = ({ children }) => children;",
    "const __demoted = ({ children }) => __demote(children);",
    "",
    "export default function GeneratedPreview({ demote = false }) {",
    "  return __jsx(MDXContent, {",
    "    components: { ComponentPreview: demote ? __demoted : __keep, p: __p },",
    "  });",
    "}",
    "",
  ].join("\n");
}

function elementSource(node, source) {
  return source.slice(node.position.start.offset, node.position.end.offset);
}

/** Every preview of one MDX file: `{ id, file, code }`. */
export function previewModules({ docPath, root, source, tree }) {
  const imports = collectImports(tree);
  return Promise.all(
    findPreviews(tree).map(async (node, index) => {
      const id = previewId(docPath, index);
      return {
        id,
        file: `${moduleName(id)}.js`,
        code: await previewModuleCode({
          docPath,
          element: elementSource(node, source),
          imports,
          root,
        }),
      };
    })
  );
}

/**
 * previews/server.ts, what `@/previews` resolves to outside the browser
 * (next.config.ts): the same loaders over static imports, resolving
 * synchronously. Prerendering then renders each preview in the same task as
 * its page, as before; a preview that rendered after an async gap and read the
 * clock (calendar, date picker) would turn the page's MDX into a dynamic hole.
 */
export function serverModuleCode(ids) {
  return [
    "// Generated by scripts/previews-index.mjs. Do not edit; this folder is git-ignored.",
    "// @ts-nocheck",
    'import type { PreviewModule } from "./index";',
    ...ids.map(
      (id, index) =>
        `import * as m${index} from ${JSON.stringify(`./${moduleName(id)}`)};`
    ),
    "",
    'export type { PreviewModule } from "./index";',
    "",
    "// A thenable React.lazy reads synchronously.",
    "const now = (module) => () => ({ then: (resolve) => resolve(module) });",
    "",
    "export const previewLoaders: Record<",
    "  string,",
    "  (() => Promise<PreviewModule>) | undefined",
    "> = {",
    ...ids.map((id, index) => `  ${JSON.stringify(id)}: now(m${index}),`),
    "};",
    "",
  ].join("\n");
}

export function indexModuleCode(ids) {
  return [
    "// Generated by scripts/previews-index.mjs. Do not edit; this folder is git-ignored.",
    'import type { ComponentType } from "react";',
    "",
    "export interface PreviewModule {",
    "  default: ComponentType<{ demote?: boolean }>;",
    "}",
    "",
    "/** ComponentPreview id (`components/button#0`) → lazy import of its body. */",
    "export const previewLoaders: Record<",
    "  string,",
    "  (() => Promise<PreviewModule>) | undefined",
    "> = {",
    ...ids.map(
      (id) =>
        `  ${JSON.stringify(id)}: () => import(${JSON.stringify(`./${moduleName(id)}`)}),`
    ),
    "};",
    "",
  ].join("\n");
}

/** Writes `content` unless the file already has it (no needless HMR). */
export function writeIfChanged(path, content) {
  let current = null;
  try {
    current = readFileSync(path, "utf8");
  } catch {
    // Missing file.
  }
  if (current === content) {
    return false;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
  return true;
}

function elementRoot(name) {
  return name ? name.split(".")[0] : null;
}

function isExpression(node) {
  return node.type === "mdxFlowExpression" || node.type === "mdxTextExpression";
}

/** Code of an element's expression attributes (`{...}` and `a={...}`). */
function attributeCode(node) {
  return (node.attributes ?? []).flatMap((attribute) => {
    if (attribute.type === "mdxJsxExpressionAttribute") {
      return [attribute.value];
    }
    return attribute.value && typeof attribute.value === "object"
      ? [attribute.value.value]
      : [];
  });
}

/** Names the MDX still uses outside the previews, after their removal. */
function usedNames(tree) {
  const names = new Set();
  const code = [];
  const walk = (node) => {
    if (node.type === "mdxjsEsm") {
      return;
    }
    if (isJsxElement(node)) {
      const root = elementRoot(node.name);
      if (root) {
        names.add(root);
      }
      code.push(...attributeCode(node));
    }
    if (isExpression(node)) {
      code.push(node.value);
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(tree);
  const joined = code.join("\n");
  return (name) => names.has(name) || mentions(joined, name);
}

/**
 * Drops the author's import specifiers that nothing outside the previews uses
 * (their bodies moved to previews/), and imports left empty. ESM that plugins
 * generated (no source position, e.g. image imports) and side-effect imports
 * stay as they are.
 */
function pruneImports(tree) {
  const isUsed = usedNames(tree);
  for (const node of tree.children) {
    if (node.type !== "mdxjsEsm" || !node.position || !node.data?.estree) {
      continue;
    }
    const body = node.data.estree.body.filter((statement) => {
      if (
        statement.type !== "ImportDeclaration" ||
        statement.specifiers.length === 0
      ) {
        return true;
      }
      statement.specifiers = statement.specifiers.filter((s) =>
        isUsed(s.local.name)
      );
      return statement.specifiers.length > 0;
    });
    node.data.estree.body = body;
    if (body.every((statement) => statement.type === "ImportDeclaration")) {
      node.value = body
        .map((statement) =>
          statement.specifiers.length === 0
            ? `import ${JSON.stringify(statement.source.value)};`
            : specifierCode(statement, statement.specifiers)
        )
        .join("\n");
    }
  }
  tree.children = tree.children.filter(
    (node) =>
      node.type !== "mdxjsEsm" || (node.data?.estree?.body.length ?? 1) > 0
  );
}

function readIndexIds(root) {
  try {
    const index = readFileSync(join(root, OUT_DIR, "index.ts"), "utf8");
    return [...index.matchAll(INDEX_ENTRY)].map((match) => match[1]);
  } catch {
    return [];
  }
}

export function writePreviewIndex(root, ids) {
  writeIfChanged(join(root, OUT_DIR, "index.ts"), indexModuleCode(ids));
  writeIfChanged(join(root, OUT_DIR, "server.ts"), serverModuleCode(ids));
}

/** Adds ids to previews/index.ts (dev: a preview was added to a page). */
function addToIndex(root, ids) {
  const known = new Set(readIndexIds(root));
  if (ids.every((id) => known.has(id))) {
    return;
  }
  for (const id of ids) {
    known.add(id);
  }
  writePreviewIndex(root, [...known].sort());
}

/**
 * Remark plugin (append after fumadocs' defaults): swaps each
 * <ComponentPreview> body for a `previewId` prop and writes that body to
 * previews/<id>.js, so the docs route never imports preview code directly.
 */
export function remarkLazyPreviews({ root = process.cwd() } = {}) {
  return async (tree, file) => {
    const docPath = file.path ? docPathFor(root, file.path) : null;
    if (!docPath) {
      return;
    }
    const source = String(file.value);
    const nodes = findPreviews(tree);
    if (nodes.length === 0) {
      return;
    }
    const modules = await previewModules({ docPath, root, source, tree });
    for (const { file: name, code } of modules) {
      writeIfChanged(join(root, OUT_DIR, name), code);
    }
    addToIndex(
      root,
      modules.map(({ id }) => id)
    );
    nodes.forEach((node, index) => {
      node.children = [];
      node.attributes = node.attributes.filter(
        (attribute) =>
          !(
            attribute.type === "mdxJsxAttribute" &&
            attribute.name === "previewId"
          )
      );
      node.attributes.push({
        type: "mdxJsxAttribute",
        name: "previewId",
        value: previewId(docPath, index),
      });
    });
    pruneImports(tree);
  };
}
