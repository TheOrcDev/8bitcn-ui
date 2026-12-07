import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const DOCS_DIR = "content/docs";

const BEHAVIORS_SUFFIX = ".behaviors.ts";
const EXTENSIONS = [".ts", ".tsx", "/index.ts", "/index.tsx"];
const MDX_EXTENSION = /\.mdx$/;
const INDEX_SEGMENT = /(^|\/)index$/;
const PREVIEW_TAG_PATTERN = /<ComponentPreview\b([^>]*)>/g;
const NAME_ATTRIBUTE = /\bname=["']([^"']+)["']/;
const TITLE_ATTRIBUTE = /\btitle=["']([^"']+)["']/;

let hooksRegistered = false;
const isFile = (path) => existsSync(path) && statSync(path).isFile();

/** `@/lib/x` or `./x` → the file tsconfig would pick, or undefined. */
const resolveLocal = (base) =>
  isFile(base) ? base : EXTENSIONS.map((ext) => base + ext).find(isFile);

/** Registers `@/` and extensionless `.ts` resolution for Node type stripping. */
export function registerTsHooks(root = ROOT) {
  if (hooksRegistered) {
    return;
  }
  hooksRegistered = true;

  registerHooks({
    resolve(specifier, context, nextResolve) {
      const fromLocal =
        context.parentURL?.startsWith("file:") &&
        !context.parentURL.includes("/node_modules/");
      let base;
      if (specifier.startsWith("@/")) {
        base = join(root, specifier.slice(2));
      } else if (fromLocal && specifier.startsWith(".")) {
        base = resolve(dirname(fileURLToPath(context.parentURL)), specifier);
      }
      const file = base ? resolveLocal(base) : undefined;
      return file
        ? { shortCircuit: true, url: pathToFileURL(file).href }
        : nextResolve(specifier, context);
    },
    load(url, context, nextLoad) {
      const isLocalTs =
        url.startsWith("file:") &&
        url.endsWith(".ts") &&
        !url.includes("/node_modules/");
      return nextLoad(
        url,
        isLocalTs ? { ...context, format: "module-typescript" } : context
      );
    },
  });

  process.removeAllListeners("warning");
  process.on("warning", (warning) => {
    if (!String(warning.message).includes("Type Stripping")) {
      console.warn(warning);
    }
  });
}

/** Loads every `behaviors/<item>.behaviors.ts` spec via type stripping. */
export async function loadBehaviorSpecs(root = ROOT, { sortBy = "item" } = {}) {
  registerTsHooks(root);
  const dir = join(root, "behaviors");
  const key = (file) =>
    sortBy === "file" ? file : file.slice(0, -BEHAVIORS_SUFFIX.length);
  const files = readdirSync(dir)
    .filter((file) => file.endsWith(BEHAVIORS_SUFFIX))
    .sort((a, b) => (key(a) < key(b) ? -1 : Number(key(a) > key(b))));

  const specs = [];
  for (const file of files) {
    const item = file.slice(0, -BEHAVIORS_SUFFIX.length);
    const { default: spec } = await import(pathToFileURL(join(dir, file)).href);
    if (spec?.item !== item) {
      throw new Error(
        `behaviors/${file}: default export must be defineBehaviors({ item: "${item}", ... })`
      );
    }
    specs.push({
      item,
      module: `./${item}.behaviors`,
      preview: spec.preview ?? spec.item,
      spec,
    });
  }
  return specs;
}

/** Lists every `.mdx` file under `content/docs`, sorted by relative path. */
export function listMdxDocs(root = ROOT) {
  const docsDir = join(root, DOCS_DIR);
  return readdirSync(docsDir, { recursive: true })
    .map((entry) => String(entry).split(sep).join("/"))
    .filter((rel) => MDX_EXTENSION.test(rel))
    .sort()
    .map((rel) => {
      const docPath = rel.replace(MDX_EXTENSION, "");
      const slug = docPath.replace(INDEX_SEGMENT, "");
      return {
        docPath,
        file: join(docsDir, rel),
        isIndex: slug !== docPath,
        leaf: docPath.split("/").at(-1),
        section: docPath.split("/")[0],
        url: slug ? `/docs/${slug}` : "/docs",
      };
    });
}

/**
 * Lists every docs page with `<ComponentPreview>` `{ name, title }` tags from
 * expanded MDX source (including previews expanded from `<CategoryShowcase>`).
 */
export async function scanDocPreviews(root = ROOT) {
  registerTsHooks(root);
  const { expandDocSource } = await import(
    pathToFileURL(join(root, "lib/expand-doc-source.ts")).href
  );
  const docsDir = join(root, DOCS_DIR);
  return listMdxDocs(root).map((doc) => {
    const expanded = expandDocSource(
      readFileSync(doc.file, "utf8"),
      doc.docPath,
      docsDir
    );
    const previews = [];
    for (const [, attrs] of expanded.matchAll(PREVIEW_TAG_PATTERN)) {
      const name = NAME_ATTRIBUTE.exec(attrs)?.[1];
      if (name) {
        previews.push({ name, title: TITLE_ATTRIBUTE.exec(attrs)?.[1] });
      }
    }
    return { ...doc, previews };
  });
}
