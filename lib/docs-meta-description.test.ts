import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  docsMetaDescription,
  MAX_DOCS_META_DESCRIPTION_LENGTH,
  MIN_DOCS_META_DESCRIPTION_LENGTH,
} from "./docs-meta-description";

const FRONTMATTER_DESCRIPTION = /^description:\s*(.+)$/m;

function expectInRange(text: string) {
  expect(text.length).toBeGreaterThanOrEqual(MIN_DOCS_META_DESCRIPTION_LENGTH);
  expect(text.length).toBeLessThanOrEqual(MAX_DOCS_META_DESCRIPTION_LENGTH);
}

describe("docsMetaDescription", () => {
  it("keeps frontmatter that already meets the SEO length target", () => {
    const description =
      "Welcome to 8bitcn/ui! This guide will help you set up and start using our retro-styled components in your project.";
    expect(docsMetaDescription({ title: "Getting Started", description })).toBe(
      description
    );
  });

  it("expands a short component description into a 110-160 character snippet", () => {
    const d = docsMetaDescription({
      title: "Button",
      description: "Displays an 8-bit button component.",
      slug: ["components", "button"],
    });
    expect(d.startsWith("Displays an 8-bit button component.")).toBe(true);
    expect(d).toContain("Pixel-art shadcn/ui Button component");
    expectInRange(d);
  });

  it("expands a short block description without inventing a missing page", () => {
    const d = docsMetaDescription({
      title: "Login Form with Icons",
      description: "Displays an 8-bit login form with social login icons.",
      slug: ["blocks", "authentication", "login-form-with-icons"],
    });
    expect(d).toContain("login form with social login icons");
    expect(d).toContain("block");
    expectInRange(d);
  });

  it("falls back to a shorter suffix when the title would overflow 160 characters", () => {
    const d = docsMetaDescription({
      title: "Retro Mode Switcher With Extra Long Title Words",
      description:
        "A retro-styled theme toggle component with pixel art sun and moon icons.",
      slug: ["components", "retro-mode-switcher"],
    });
    expect(d).toContain("theme toggle component");
    expect(d.endsWith("apps.")).toBe(true);
    expectInRange(d);
  });

  it("keeps a complete sentence when a near-limit description cannot fit the long suffix", () => {
    const d = docsMetaDescription({
      title: "Avatar",
      description:
        "An 8-bit style avatar component that displays user profile images with optional pixelation and fallback.",
      slug: ["components", "avatar"],
    });
    expect(d).toContain("user profile images");
    expect(d.endsWith(".")).toBe(true);
    expectInRange(d);
  });

  it("keeps the migration page description between 70 and 160 characters", () => {
    const source = readFileSync(
      resolve(import.meta.dirname, "../content/docs/migration-ui-sdk.mdx"),
      "utf8"
    );
    const description = source.match(FRONTMATTER_DESCRIPTION)?.[1];
    if (!description) {
      throw new Error("migration-ui-sdk.mdx is missing a description");
    }

    expect(description).toContain("Radix UI");
    expect(description).toContain("UI SDK");
    expect(description).toContain("React 19");
    expect(description.toLowerCase()).toContain("deprecated");
    expect(description.toLowerCase()).toContain("install");
    expect(description.length).toBeGreaterThanOrEqual(70);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(
      docsMetaDescription({
        title: "Migrate to UI SDK",
        description,
        slug: ["migration-ui-sdk"],
      })
    ).toBe(description);
  });
});
