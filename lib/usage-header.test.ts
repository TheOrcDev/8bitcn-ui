import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { buildPackage } from "@/lib/package";
import {
  DOCS_PAGES,
  splitUsageHeader,
  USAGE,
  usageHeader,
  withUsageHeader,
} from "@/lib/usage-header";

const SERVED_BUTTON_START =
  /^import \{ Button as UiButton \} from "@ui-sdk\/react\/button";\n\n\/\*\*\n \* 8bitcn button\. /;
const KNOWN_KEYS = new Set(["use", "also", "imports", "notes"]);
const path = (name: string) => `components/ui/8bit/${name}.tsx`;
const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

async function servedFile(item: string, file: string) {
  const pkg = await buildPackage(item);
  return pkg?.files.find((entry) => entry.path === file)?.content ?? "";
}

describe("usage headers", () => {
  it("build for every usage.json entry, from a file without one", () => {
    for (const [name, entry] of Object.entries(USAGE)) {
      for (const key of Object.keys(entry)) {
        expect(KNOWN_KEYS, `${name}: ${key}`).toContain(key);
      }
      expect(entry.use.trim(), name).not.toBe("");
      const source = read(path(name));
      expect(splitUsageHeader(source)[1], name).toBe("");
      const header = usageHeader(name, entry, source);
      expect(header.slice(3, -4), name).not.toContain("*/");
      const [before, served, after] = splitUsageHeader(
        withUsageHeader(path(name), source)
      );
      expect(served.trim(), name).toBe(header.trim());
      expect(before + after, name).toBe(source);
    }
  });

  it("refuse an example that names a part nothing exports", () => {
    expect(() =>
      usageHeader("button", { use: "<Buton>Go</Buton>" }, read(path("button")))
    ).toThrow("no file in button exports <Buton>");
  });

  it("go after the first statement of a served component", async () => {
    const button = await servedFile("button", path("button"));
    expect(button).toMatch(SERVED_BUTTON_START);
    expect(button).toContain(
      'import { Button } from "@/components/ui/8bit/button";'
    );
  });

  it("stay on 8bit files a block bundles, and stay off legacy copies", async () => {
    expect(await servedFile("login-form", path("button"))).toContain(
      " * 8bitcn button. Usage"
    );
    const legacy = await servedFile(
      "legacy-button",
      "components/ui/8bit/legacy/button.tsx"
    );
    expect(legacy).not.toBe("");
    expect(splitUsageHeader(legacy)[1]).toBe("");
  });

  it("know every component docs page, from a list that matches the folder", () => {
    const folder = readdirSync(join(process.cwd(), "content/docs/components"))
      .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
      .map((file) => file.slice(0, -".mdx".length))
      .sort();
    expect(DOCS_PAGES.size).toBeGreaterThan(0);
    expect(DOCS_PAGES.has("button")).toBe(true);
    expect([...DOCS_PAGES].sort(), "run node scripts/nav-items.mjs").toEqual(
      folder
    );
  });

  it("link the docs page only where one exists", () => {
    const more = (name: string) =>
      usageHeader(name, USAGE[name], read(path(name)))
        .split("\n")
        .find((line) => line.startsWith(" * More: "));
    expect(more("button")).toBe(
      " * More: components/ui/8bit/AGENTS.md (or https://8bitcn.com/docs/components/button)"
    );
    expect(more("icons")).toBe(" * More: components/ui/8bit/AGENTS.md");
  });

  it("leave other files as they are", () => {
    const css = "components/ui/8bit/styles/retro.css";
    expect(withUsageHeader(css, read(css))).toBe(read(css));
  });
});
