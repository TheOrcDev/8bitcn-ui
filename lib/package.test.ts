import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { buildPackage, buildRegistry } from "@/lib/package";
import { packageNameOf } from "@/lib/registry-response";

const ALIAS_IMPORT = /(?:from\s+|import\s*\(?\s*)["']@\//;

async function served(name: string) {
  const pkg = await buildPackage(name);
  if (!pkg) {
    throw new Error(`no package ${name}`);
  }
  return pkg;
}

describe("buildPackage", () => {
  it("returns null for an item registry.json doesn't have", async () => {
    expect(await buildPackage("does-not-exist")).toBeNull();
    expect(await buildPackage("radix/hero1")).toBeNull();
    expect(await buildPackage("radix/legacy-dialog")).toBeNull();
  });

  it("serves each variant under its own name with its own files", async () => {
    const uiSdk = await served("dialog");
    const radix = await served("radix/dialog");
    const legacy = await served("legacy-dialog");

    expect(uiSdk.name).toBe("dialog");
    expect(radix.name).toBe("radix/dialog");
    expect(legacy.name).toBe("legacy-dialog");
    expect(uiSdk.files[0].content).toContain("@ui-sdk/react");
    expect(radix.files[0].content).not.toContain("@ui-sdk/react");
    expect(radix.files.map((file) => file.target)).toEqual(
      legacy.files.map((file) => file.target)
    );
  });

  it("imports the Radix UI version's own files relatively, for any alias", async () => {
    const radix = await served("radix/dialog");
    const own = radix.files.find(
      (file) => file.target === "components/ui/8bit/dialog.tsx"
    );
    const part = radix.files.find(
      (file) => file.target === "components/ui/8bit/radix/dialog.tsx"
    );

    expect(own?.content).toContain('from "./radix/dialog"');
    expect(own?.content).toContain('from "../../../lib/utils"');
    expect(own?.content).toContain('import "./styles/retro.css"');
    expect(part?.content).toContain('from "./button"');
    for (const file of radix.files) {
      expect(file.content, file.target).not.toMatch(ALIAS_IMPORT);
    }
  });
});

describe("buildRegistry", () => {
  it("lists Radix UI versions as radix/<name>, once", async () => {
    const { items } = await buildRegistry();
    const names = items.map((item) => item.name);

    expect(names).toContain("dialog");
    expect(names).toContain("radix/dialog");
    expect(names.filter((name) => name.startsWith("legacy-"))).toEqual([]);
    expect(new Set(names).size).toBe(names.length);
    expect(items.find((item) => item.name === "radix/dialog")?.title).toMatch(
      "Radix UI"
    );
  });
});

describe("packageNameOf", () => {
  it("strips only the trailing .json", () => {
    expect(packageNameOf("dialog.json")).toBe("dialog");
    expect(packageNameOf("dialog.json.json")).toBe("dialog.json");
    expect(packageNameOf("dialog")).toBeNull();
    expect(packageNameOf(".json")).toBeNull();
  });
});
