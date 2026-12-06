import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { RADIX_PARTS_DIR, withRadixParts } from "@/lib/radix-item";
import registry from "@/registry.json";

const SHADCN_PART_IMPORT = /["']@\/components\/ui\/[a-z0-9-]+["']/;
const RELATIVE_PART_IMPORT = /["']\.\.\/[a-z0-9-]+["']/;
const BARE_NAME = /^[a-z0-9-]+$/;

const legacyItems = registry.items.filter((item) =>
  item.name.startsWith("legacy-")
);

function served(name: string) {
  const item = registry.items.find((entry) => entry.name === name);
  if (!item) {
    throw new Error(`registry.json has no ${name}`);
  }
  return withRadixParts({
    ...item,
    files: (item.files ?? []).map((file) => ({
      ...file,
      content: readFileSync(join(process.cwd(), file.path), "utf8"),
    })),
  });
}

describe("withRadixParts", () => {
  it("ships dialog with its own Radix dialog and button parts", () => {
    const item = served("legacy-dialog");

    expect(item.files.map((file) => file.target)).toEqual([
      "components/ui/8bit/dialog.tsx",
      "components/ui/8bit/styles/retro.css",
      `${RADIX_PARTS_DIR}/button.tsx`,
      `${RADIX_PARTS_DIR}/dialog.tsx`,
    ]);
    expect(item.registryDependencies).toEqual([]);
    expect(item.dependencies).toEqual(
      expect.arrayContaining(["radix-ui", "cn"])
    );

    const own = item.files[0].content;
    expect(own).toContain('from "@/components/ui/8bit/radix/dialog"');
    expect(own).not.toMatch(SHADCN_PART_IMPORT);

    const part = item.files[3].content;
    expect(part).toContain('from "radix-ui"');
    expect(part).toContain('from "@/components/ui/8bit/radix/button"');
  });

  it("writes every file as registry:file, so shadcn never rewrites asChild", () => {
    for (const legacy of legacyItems) {
      for (const file of served(legacy.name).files) {
        expect(file.type, `${legacy.name}: ${file.target}`).toBe(
          "registry:file"
        );
      }
    }
  });

  it("leaves no import of the project's own shadcn parts", () => {
    for (const legacy of legacyItems) {
      for (const file of served(legacy.name).files) {
        const where = `${legacy.name}: ${file.target}`;
        expect(file.content, where).not.toMatch(SHADCN_PART_IMPORT);
        if (file.target?.startsWith("components/ui/8bit/")) {
          expect(file.content, where).not.toMatch(RELATIVE_PART_IMPORT);
        }
      }
    }
  });

  it("drops the style-dependent shadcn registry dependencies", () => {
    for (const legacy of legacyItems) {
      const { registryDependencies = [] } = served(legacy.name);
      expect(
        registryDependencies.filter((dependency) => BARE_NAME.test(dependency)),
        legacy.name
      ).toEqual([]);
    }
  });

  it("adds the packages the Radix UI files import", () => {
    expect(served("legacy-select").dependencies).toContain(
      "@radix-ui/react-select"
    );
    expect(served("legacy-toast").dependencies).toContain("sonner");
    expect(served("legacy-drawer").dependencies).toContain("vaul");
  });

  it("resolves toggle-group's relative import to its own part", () => {
    const item = served("legacy-toggle-group");

    expect(item.files[0].content).toContain(
      '"@/components/ui/8bit/radix/toggle-group"'
    );
    expect(item.files.map((file) => file.target)).toContain(
      `${RADIX_PARTS_DIR}/toggle-group.tsx`
    );
  });
});
