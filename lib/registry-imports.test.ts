import { posix } from "node:path";

import { describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { buildPackage } from "@/lib/package";
import { radixItemNames, registryItemName } from "@/lib/registry-variants";
import { registryItems } from "@/lib/test-fixtures/registry";
import { withoutUsageHeader } from "@/lib/usage-header";

const IMPORT_SPEC = /(?:from\s+|import\s*\(?\s*)["']([^"']+)["']/g;
const SOURCE_FILE = /\.(?:tsx?|jsx?)$/;
const LOCAL_SPEC = /^(?:\.|\/|@\/|~\/|node:|#)/;
const EIGHT_BIT_ALIAS = "@/components/ui/8bit/";
const RESOLVE_SUFFIXES = ["", ".tsx", ".ts", ".jsx", ".js", "/index.tsx"];
const PROVIDED = new Set(["react", "react-dom", "next"]);

function packageOf(spec: string): string {
  const segments = spec.split("/");
  return spec.startsWith("@") ? segments.slice(0, 2).join("/") : segments[0];
}

function depName(spec: string): string {
  const at = spec.lastIndexOf("@");
  return at > 0 ? spec.slice(0, at) : spec;
}

const names = [
  ...registryItems.map((item) => item.name),
  ...radixItemNames(registryItems).map((name) =>
    registryItemName(name, "radix")
  ),
];

async function served(name: string) {
  const pkg = await buildPackage(name);
  if (!pkg) {
    throw new Error(`no package ${name}`);
  }
  return pkg;
}

describe("served registry items", () => {
  it("list every package their files import", async () => {
    for (const name of names) {
      const pkg = await served(name);
      const listed = new Set((pkg.dependencies ?? []).map(depName));
      for (const file of pkg.files.filter((e) => SOURCE_FILE.test(e.path))) {
        for (const [, spec] of withoutUsageHeader(file.content).matchAll(
          IMPORT_SPEC
        )) {
          if (LOCAL_SPEC.test(spec) || PROVIDED.has(packageOf(spec))) {
            continue;
          }
          expect(
            listed.has(packageOf(spec)),
            `${name}: ${file.target ?? file.path} imports ${spec}`
          ).toBe(true);
        }
      }
    }
  });

  it("ship every 8bit file and stylesheet their files import", async () => {
    for (const name of names) {
      const pkg = await served(name);
      const shipped = new Set(pkg.files.map((f) => f.target ?? f.path));
      for (const file of pkg.files.filter((e) => SOURCE_FILE.test(e.path))) {
        const from = file.target ?? file.path;
        for (const [, spec] of withoutUsageHeader(file.content).matchAll(
          IMPORT_SPEC
        )) {
          let base: string | undefined;
          if (spec.startsWith(".")) {
            base = posix.join(posix.dirname(from), spec);
          } else if (spec.startsWith(EIGHT_BIT_ALIAS)) {
            base = spec.slice(2);
          }
          if (!base?.startsWith("components/ui/8bit/")) {
            continue;
          }
          expect(
            RESOLVE_SUFFIXES.some((suffix) => shipped.has(`${base}${suffix}`)),
            `${name}: ${from} imports ${spec}, which it doesn't ship`
          ).toBe(true);
        }
      }
    }
  });
});
