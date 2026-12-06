import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { behaviorItems } from "@/behaviors";
import {
  behaviorFlags,
  describeExpectation,
  describeInput,
  describeStep,
} from "@/lib/behaviors-describe";

describe("describeExpectation", () => {
  it("reads every expectation kind", () => {
    expect(
      describeExpectation({
        ref: "Theme",
        state: { open: true, value: "dark" },
      })
    ).toBe('"Theme" has open = true, value = "dark"');
    expect(describeExpectation({ ref: "Edit profile", absent: true })).toBe(
      '"Edit profile" is no longer on the page'
    );
    expect(
      describeExpectation({ ref: "Theme", refused: 'No item "Sepia"' })
    ).toBe('The bridge refuses the step on "Theme" with "No item "Sepia""');
    expect(
      describeExpectation({
        change: { key: "value", ref: "Theme", source: "agent", value: "dark" },
      })
    ).toBe('A value change is reported on "Theme" to "dark" from agent');
    expect(
      describeExpectation({
        dom: { selector: "[data-slot='badge']", text: "Badge", count: 2 },
      })
    ).toBe(
      "The preview shows at least 2 × [data-slot='badge'] containing \"Badge\""
    );
  });
});

describe("describeStep and describeInput", () => {
  it("formats a step the way an agent sends it", () => {
    expect(
      describeStep({ ref: "Airplane mode", action: "setChecked", args: [true] })
    ).toBe("Airplane mode · setChecked(true)");
    expect(
      describeStep({ ref: "Open Dialog", action: "press", args: [] })
    ).toBe("Open Dialog · press()");
  });

  it("formats inputs and flags", () => {
    expect(describeInput("name", { type: "string", default: "Hyrule" })).toBe(
      'name: string = "Hyrule"'
    );
    expect(
      behaviorFlags({
        id: "keys",
        title: "Keyboard",
        intent: "Use the keys",
        steps: [],
        expect: [],
        ciOnly: true,
        needsPerson: true,
        pattern: { name: "dialog" },
      })
    ).toEqual(["needs a person", "CI only: dialog pattern"]);
  });
});

// scripts/behaviors-publish.mjs must publish every behaviors file.
describe("behaviors-publish", () => {
  const out = mkdtempSync(join(tmpdir(), "behaviors-publish-"));
  afterAll(() => rmSync(out, { force: true, recursive: true }));

  it("writes the index, the schema and one file per item", () => {
    execFileSync(
      process.execPath,
      ["scripts/behaviors-publish.mjs", "--out", out],
      { stdio: "pipe" }
    );
    const index = JSON.parse(readFileSync(join(out, "behaviors.json"), "utf8"));
    const schema = JSON.parse(
      readFileSync(join(out, "behaviors.schema.json"), "utf8")
    );
    expect(schema.$defs.index).toBeDefined();
    expect(index.schemaVersion).toBe(1);

    const items = Object.keys(behaviorItems).sort();
    expect(index.items.map((entry: { item: string }) => entry.item)).toEqual(
      items
    );
    for (const item of items) {
      const file = JSON.parse(
        readFileSync(join(out, "behaviors", `${item}.json`), "utf8")
      );
      expect(file.item).toBe(item);
      expect(file.behaviors.length).toBeGreaterThan(0);
      for (const behavior of file.behaviors) {
        expect(behavior.expected).toHaveLength(behavior.expect.length);
        expect(typeof behavior.needsPerson).toBe("boolean");
        expect(typeof behavior.ciOnly).toBe("boolean");
      }
    }
  });

  it("links each item to its own docs page, with the previews it needs", () => {
    const index = JSON.parse(readFileSync(join(out, "behaviors.json"), "utf8"));
    const docsOf = (item: string) =>
      index.items.find((entry: { item: string }) => entry.item === item)?.docs;

    // calendar-block.mdx also previews "calendar", without "Calendar range".
    expect(docsOf("calendar")).toBe("/docs/components/calendar");
    expect(docsOf("chart")).toBe("/docs/components/chart");
    expect(docsOf("not-found1")).toBe("/docs/blocks/layout/not-found1");

    for (const entry of index.items as {
      behaviors: { previewTitle?: string }[];
      docs: string;
      item: string;
    }[]) {
      // A page of its own, not a section index that previews many items.
      const page = join("content", `${entry.docs}.mdx`);
      expect(existsSync(page), `${entry.item}: ${entry.docs}`).toBe(true);
      const source = readFileSync(page, "utf8");
      for (const { previewTitle } of entry.behaviors) {
        if (previewTitle) {
          expect(source, `${entry.item}: ${entry.docs}`).toContain(
            `title="${previewTitle}"`
          );
        }
      }
    }
  });
});
