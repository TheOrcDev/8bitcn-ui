import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  commandForChoices,
  commandItemName,
  installCommand,
} from "@/lib/install-command";
import {
  presentRegistryItem,
  RADIX_DEPRECATION,
  radixItemNames,
  registryItemName,
  sourceItemName,
} from "@/lib/registry-variants";
import registry from "@/registry.json";

const LEGACY_WORDING = /legacy/i;
const GUIDE = "docs/agent-guide/AGENTS.md";
const RADIX_DESCRIPTION =
  /^.+ Radix UI version( \(react-day-picker\))?; @8bitcn\/[a-z-]+ installs the UI SDK version\. /;

function item(name: string) {
  const found = registry.items.find((entry) => entry.name === name);
  if (!found) {
    throw new Error(`registry.json has no ${name}`);
  }
  return found as typeof found & { docs?: string };
}

describe("registry variants", () => {
  it("maps the Radix UI path to the legacy item and back", () => {
    expect(registryItemName("dialog", "radix")).toBe("radix/dialog");
    expect(registryItemName("dialog", "ui-sdk")).toBe("dialog");
    expect(sourceItemName("radix/dialog")).toBe("legacy-dialog");
    expect(sourceItemName("dialog")).toBe("dialog");
    expect(sourceItemName("legacy-dialog")).toBe("legacy-dialog");
  });

  it("lists every legacy item as a Radix UI version", () => {
    const names = radixItemNames(registry.items);
    const legacyCount = registry.items.filter((entry) =>
      entry.name.startsWith("legacy-")
    ).length;

    expect(names).toHaveLength(legacyCount);
    expect(names).toEqual(
      expect.arrayContaining(["button", "dialog", "toast", "calendar"])
    );
    expect(names).not.toContain("card");
  });

  it("serves radix/<name> under that name with Radix UI wording", () => {
    const presented = presentRegistryItem(
      item("legacy-dialog"),
      "radix/dialog"
    );

    expect(presented.name).toBe("radix/dialog");
    expect(presented.title).toBe("8-bit Dialog (Radix UI)");
    expect(presented.description).toBe(
      `A simple 8-bit dialog component. Radix UI version; @8bitcn/dialog installs the UI SDK version. ${RADIX_DEPRECATION}`
    );
    expect(presented.files).toEqual(item("legacy-dialog").files);
  });

  it("marks every Radix UI version deprecated, in the same words", () => {
    const legacy = registry.items.filter((entry) =>
      entry.name.startsWith("legacy-")
    );

    expect(legacy).toHaveLength(43);
    for (const entry of legacy) {
      expect(entry.description, entry.name).toMatch(RADIX_DESCRIPTION);
      expect(
        entry.description.endsWith(` ${RADIX_DEPRECATION}`),
        entry.name
      ).toBe(true);
    }
    for (const entry of registry.items) {
      if (!entry.name.startsWith("legacy-")) {
        expect(entry.description ?? "", entry.name).not.toContain("Deprecated");
      }
    }
  });

  it("keeps the legacy-<name> alias name", () => {
    const presented = presentRegistryItem(item("legacy-dialog"));

    expect(presented.name).toBe("legacy-dialog");
    expect(presented.title).toBe("8-bit Dialog (Radix UI)");
  });

  it("names the Radix-era library where it isn't Radix", () => {
    expect(item("legacy-calendar").title).toBe(
      "8-bit Calendar (Radix UI, react-day-picker)"
    );
  });

  it("names the Radix UI versions once, in the agent guide, not per item", () => {
    const guide = readFileSync(join(process.cwd(), GUIDE), "utf8");

    expect(guide).toContain("@8bitcn/radix/<name>");
    for (const entry of registry.items) {
      const docs = "docs" in entry ? String(entry.docs) : "";
      expect(docs, entry.name).not.toContain("stays available");
      expect(docs, entry.name).not.toContain("layer.css");
    }
  });

  it("leaves no legacy wording in any served item", () => {
    for (const entry of registry.items) {
      const presented = presentRegistryItem(entry);
      const text = JSON.stringify({
        title: presented.title,
        description: presented.description,
        docs: "docs" in presented ? presented.docs : undefined,
      });
      expect(text).not.toMatch(LEGACY_WORDING);
    }
  });

  it("builds the install command for each choice", () => {
    expect(installCommand("pnpm", "dialog", "ui-sdk")).toBe(
      "pnpm dlx shadcn@latest add @8bitcn/dialog"
    );
    expect(installCommand("bun", "dialog", "radix")).toBe(
      "bunx --bun shadcn@latest add @8bitcn/radix/dialog"
    );
  });

  it("rewrites a whole shadcn add command for the chosen library", () => {
    const command = "pnpm dlx shadcn@latest add @8bitcn/dialog";

    expect(commandItemName(command)).toBe("dialog");
    expect(commandItemName("pnpm dlx shadcn@latest mcp init")).toBeNull();
    expect(commandForChoices(command, "pnpm", "radix")).toBe(
      "pnpm dlx shadcn@latest add @8bitcn/radix/dialog"
    );
    expect(commandForChoices(command, "pnpm", "ui-sdk")).toBe(command);
    expect(commandForChoices(command, "npm", "radix")).toBe(
      "npx shadcn@latest add @8bitcn/radix/dialog"
    );
    expect(commandForChoices(command, "bun", "ui-sdk")).toBe(
      "bunx --bun shadcn@latest add @8bitcn/dialog"
    );
    expect(
      commandForChoices("pnpm dlx shadcn@latest mcp init", "npm", "radix")
    ).toBe("pnpm dlx shadcn@latest mcp init");
  });
});
