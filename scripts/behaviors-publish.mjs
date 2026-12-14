#!/usr/bin/env node
// Publishes every behaviors/<item>.behaviors.ts as JSON for agents:
//
//   public/r/behaviors.json              index of every item and its behaviors
//   public/r/behaviors/<item>.json       one item: steps, expectations, replay info
//   public/r/behaviors.schema.json       JSON Schema for both files
//
// The output is generated (git-ignored) and rebuilt before every build, so a
// new behaviors file is published without touching a shared list. The format
// is documented on /docs/agents.
//
// Usage: node scripts/behaviors-publish.mjs [--out <dir>]   (default: public/r)
//
// The behaviors files are TypeScript. Node strips the types itself (Node 22.18+
// / 23.6+); the hook below only resolves the `@/` alias and extensionless
// imports the way tsconfig does.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import {
  loadBehaviorSpecs,
  ROOT,
  registerTsHooks,
  scanDocPreviews,
} from "./lib/helpers.mjs";

const SCHEMA_VERSION = 1;
const COMPONENT_TYPES = new Set(["registry:component", "registry:ui"]);

function argValue(flag) {
  const index = process.argv.indexOf(flag);
  return index === -1 ? undefined : process.argv[index + 1];
}

const outDir = resolve(ROOT, argValue("--out") ?? "public/r");

registerTsHooks(ROOT);

const { behaviorFlags, describeExpectation, describeInput, describeStep } =
  await import(pathToFileURL(join(ROOT, "lib/behaviors-describe.ts")).href);

// --- Where each item is documented ----------------------------------------

/**
 * ComponentPreview name → every docs page that previews it: its URL, its
 * section (`components`, `blocks`, …), whether it's a section index, and the
 * titles of its previews of that name.
 */
async function docsPages() {
  const pages = new Map();
  for (const { previews, ...doc } of await scanDocPreviews(ROOT)) {
    const titles = new Map();
    for (const { name, title } of previews) {
      if (!titles.has(name)) {
        titles.set(name, new Set());
      }
      if (title) {
        titles.get(name).add(title);
      }
    }
    for (const [name, previewTitles] of titles) {
      if (!pages.has(name)) {
        pages.set(name, []);
      }
      pages.get(name).push({ ...doc, titles: previewTitles });
    }
  }
  return pages;
}

/**
 * The docs page an item's behaviors run on. Several pages can preview the
 * same name (calendar has its component page and a block page; blocks have a
 * section index that previews them all), so in order of preference: a page
 * with every preview the behaviors name in `previewTitle`, not a section
 * index, named after the item, in the section that matches its type
 * (components/ for components), then the first alphabetically.
 */
function docsPageFor(spec, preview, type, pages) {
  const needed = [
    ...new Set(
      spec.behaviors.map((behavior) => behavior.previewTitle).filter(Boolean)
    ),
  ];
  const section = COMPONENT_TYPES.has(type) ? "components" : "blocks";
  const rank = (page) => [
    needed.every((title) => page.titles.has(title)) ? 0 : 1,
    page.isIndex ? 1 : 0,
    page.leaf === spec.item || page.leaf === preview ? 0 : 1,
    page.section === section ? 0 : 1,
  ];
  const candidates = pages.get(preview) ?? [];
  const best = candidates.reduce((chosen, page) => {
    if (!chosen) {
      return page;
    }
    const a = rank(page);
    const b = rank(chosen);
    const index = a.findIndex((value, i) => value !== b[i]);
    return index !== -1 && a[index] < b[index] ? page : chosen;
  }, null);
  return best?.url ?? null;
}

const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));
const registry = new Map(
  readJson("registry.json").items.map((item) => [item.name, item])
);
const uiSdk = readJson("package.json").dependencies?.["@ui-sdk/react"] ?? null;

// --- Build the JSON --------------------------------------------------------

function publishedBehavior(behavior) {
  return {
    id: behavior.id,
    title: behavior.title,
    intent: behavior.intent,
    inputs: behavior.inputs ?? {},
    steps: behavior.steps,
    expect: behavior.expect,
    expected: behavior.expect.map(describeExpectation),
    needsPerson: behavior.needsPerson === true,
    ciOnly: behavior.ciOnly === true,
    ...(behavior.pattern ? { pattern: behavior.pattern } : {}),
    ...(behavior.previewTitle ? { previewTitle: behavior.previewTitle } : {}),
    summary: {
      steps: behavior.steps.map(describeStep),
      inputs: Object.entries(behavior.inputs ?? {}).map(([name, input]) =>
        describeInput(name, input)
      ),
      flags: behaviorFlags(behavior),
    },
  };
}

function indexBehavior(behavior) {
  // The index carries what an agent needs to choose a behavior: its inputs,
  // what it proves and whether it can run it. Steps live in the item file.
  return {
    id: behavior.id,
    title: behavior.title,
    intent: behavior.intent,
    inputs: behavior.inputs ?? {},
    expect: behavior.expect,
    expected: behavior.expect.map(describeExpectation),
    needsPerson: behavior.needsPerson === true,
    ciOnly: behavior.ciOnly === true,
    ...(behavior.previewTitle ? { previewTitle: behavior.previewTitle } : {}),
  };
}

function replayFor(preview) {
  return {
    browser: `await window.__8bitcn.behaviors.run(${JSON.stringify(preview)})`,
    webmcp: { tool: "run_behavior", input: { name: preview } },
    act: "Send each behavior's steps to agent.act({ steps }) one at a time, then check expect against agent.snapshot().",
  };
}

const specs = await loadBehaviorSpecs(ROOT, { sortBy: "item" });
const pages = await docsPages();
const items = [];
const published = [];

for (const { preview, spec } of specs) {
  const entry = registry.get(spec.item);
  const docs = docsPageFor(spec, preview, entry?.type ?? null, pages);
  const meta = {
    item: spec.item,
    title: entry?.title ?? spec.item,
    description: entry?.description ?? null,
    type: entry?.type ?? null,
    preview,
    docs,
    registry: `/r/${spec.item}.json`,
    behaviorsUrl: `/r/behaviors/${spec.item}.json`,
  };

  published.push({
    $schema: "/r/behaviors.schema.json#/$defs/itemFile",
    schemaVersion: SCHEMA_VERSION,
    uiSdk,
    ...meta,
    replay: replayFor(preview),
    behaviors: spec.behaviors.map(publishedBehavior),
  });

  items.push({
    ...meta,
    counts: {
      behaviors: spec.behaviors.length,
      needsPerson: spec.behaviors.filter((b) => b.needsPerson).length,
      ciOnly: spec.behaviors.filter((b) => b.ciOnly).length,
    },
    behaviors: spec.behaviors.map(indexBehavior),
  });
}

const index = {
  $schema: "/r/behaviors.schema.json#/$defs/index",
  schemaVersion: SCHEMA_VERSION,
  uiSdk,
  docs: "/docs/agents",
  howToReplay: [
    "Open the item's docs page (docs). Every behavior runs against the live preview there.",
    'In the page: await window.__8bitcn.behaviors.run("<preview>") plays every runnable behavior and returns pass/fail per behavior.',
    "Through WebMCP: call list_behaviors, then run_behavior with { name: preview }.",
    "By hand: fetch behaviorsUrl and send each behavior's steps to agent.act() one at a time; check expect against agent.snapshot().",
    "Skip behaviors with needsPerson (a person must confirm) and ciOnly (keyboard and ARIA checks for CI).",
  ],
  items,
};

const schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "/r/behaviors.schema.json",
  title: "8bitcn behaviors",
  description:
    "Published behaviors of 8bitcn registry items: UI SDK act() steps and the expectations that prove them. See /docs/agents.",
  $defs: {
    input: {
      type: "object",
      required: ["type", "default"],
      properties: {
        type: { enum: ["string", "number", "boolean"] },
        default: {},
        enum: { type: "array" },
      },
    },
    step: {
      description: "A UI SDK agent.act() step, sent as written.",
      type: "object",
      required: ["ref", "action"],
      additionalProperties: false,
      properties: {
        ref: {
          type: "string",
          description:
            'A label ("Theme"), a kind ("slider"), a place and a label ("dialog > Name") or a button\'s text.',
        },
        action: { type: "string" },
        args: { type: "array" },
      },
    },
    expectation: {
      description:
        "Exactly one of state, absent, refused, change or dom. Checked after the steps (polled for up to 1.5 s).",
      type: "object",
      oneOf: [
        { required: ["ref", "state"] },
        { required: ["ref", "absent"] },
        { required: ["ref", "refused"] },
        { required: ["change"] },
        { required: ["dom"] },
      ],
      properties: {
        ref: { type: "string" },
        state: {
          type: "object",
          description: "Subset match against the agent.snapshot() entry.",
        },
        absent: { const: true },
        refused: {
          type: "string",
          description: "Text the bridge's error must contain.",
        },
        change: {
          type: "object",
          required: ["key"],
          properties: {
            key: { type: "string" },
            ref: { type: "string" },
            source: { type: "string" },
            value: {},
          },
        },
        dom: {
          type: "object",
          properties: {
            selector: { type: "string" },
            role: { type: "string" },
            name: { type: "string" },
            text: { type: "string" },
            count: { type: "integer", minimum: 1 },
          },
        },
      },
    },
    flags: {
      type: "object",
      properties: {
        needsPerson: {
          type: "boolean",
          description:
            "The target carries data-agent-confirm. An agent must ask a person; runners skip it.",
        },
        ciOnly: {
          type: "boolean",
          description:
            "Keyboard and ARIA pattern check (checkPattern) that only runs in CI.",
        },
        previewTitle: {
          type: "string",
          description:
            "Title of the docs preview this behavior runs in, when a page has several.",
        },
      },
    },
    indexBehavior: {
      allOf: [{ $ref: "#/$defs/flags" }],
      type: "object",
      required: ["id", "title", "intent", "inputs", "expect", "expected"],
      properties: {
        id: { type: "string", pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" },
        title: { type: "string" },
        intent: { type: "string" },
        inputs: {
          type: "object",
          additionalProperties: { $ref: "#/$defs/input" },
        },
        expect: { type: "array", items: { $ref: "#/$defs/expectation" } },
        expected: {
          type: "array",
          items: { type: "string" },
          description: "expect, in plain English.",
        },
      },
    },
    itemMeta: {
      type: "object",
      required: ["item", "preview", "registry", "behaviorsUrl"],
      properties: {
        item: { type: "string", description: "Registry name." },
        title: { type: "string" },
        description: { type: ["string", "null"] },
        type: { type: ["string", "null"] },
        preview: {
          type: "string",
          description:
            "ComponentPreview name on the docs page; the name to pass to behaviors.run().",
        },
        docs: {
          type: ["string", "null"],
          description: "Docs page with the live preview.",
        },
        registry: { type: "string" },
        behaviorsUrl: { type: "string" },
      },
    },
    index: {
      type: "object",
      required: ["schemaVersion", "items"],
      properties: {
        schemaVersion: { const: SCHEMA_VERSION },
        uiSdk: { type: ["string", "null"] },
        howToReplay: { type: "array", items: { type: "string" } },
        items: {
          type: "array",
          items: {
            allOf: [{ $ref: "#/$defs/itemMeta" }],
            properties: {
              counts: { type: "object" },
              behaviors: {
                type: "array",
                items: { $ref: "#/$defs/indexBehavior" },
              },
            },
          },
        },
      },
    },
    itemFile: {
      allOf: [{ $ref: "#/$defs/itemMeta" }],
      type: "object",
      required: ["schemaVersion", "behaviors"],
      properties: {
        schemaVersion: { const: SCHEMA_VERSION },
        replay: { type: "object" },
        behaviors: {
          type: "array",
          items: {
            allOf: [{ $ref: "#/$defs/indexBehavior" }],
            required: ["steps"],
            properties: {
              steps: { type: "array", items: { $ref: "#/$defs/step" } },
              pattern: { type: "object" },
              summary: { type: "object" },
            },
          },
        },
      },
    },
  },
};

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const itemsDir = join(outDir, "behaviors");
rmSync(itemsDir, { force: true, recursive: true });
mkdirSync(itemsDir, { recursive: true });

for (const file of published) {
  writeFileSync(join(itemsDir, `${file.item}.json`), json(file));
}
writeFileSync(join(outDir, "behaviors.json"), json(index));
writeFileSync(join(outDir, "behaviors.schema.json"), json(schema));

console.log(
  `behaviors: published ${published.length} item(s) to ${relative(ROOT, outDir)}/behaviors.json`
);
