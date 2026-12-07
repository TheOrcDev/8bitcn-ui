import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { Theme } from "@/lib/themes";

import { classicThemes, OUT, siteThemesCss } from "./site-themes.mjs";

describe("site themes", () => {
  it("app/site-themes.generated.css is up to date (run node scripts/site-themes.mjs)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(siteThemesCss());
  });

  it("has a class for every theme the picker offers", () => {
    const classes = [...siteThemesCss().matchAll(/^\.theme-([a-z0-9-]+) \{/gm)];
    expect(classes.map((m) => m[1]).sort()).toEqual(
      Object.values(Theme).sort()
    );
  });
});

describe("classicThemes", () => {
  it("keeps the later of two different declarations, where it stands", () => {
    const css = classicThemes(`.theme-default {
  --ring: red;
  --border: blue;
  --ring: green;
}`);
    expect(css).toBe(`.theme-default {
  --border: blue;
  --ring: green;
}`);
  });

  it("keeps the first of two declarations with the same site value", () => {
    // retro-globals.css declares default's --radius twice (0.65rem, then 0rem);
    // both become 0rem on the site.
    const css = classicThemes(`.theme-default {
  :root {
    --radius: 0.65rem;
    --background: white;
    --radius: 0rem;
  }
}`);
    expect(css).toBe(`.theme-default {

  :root {
    --radius: 0rem;
    --background: white;
  }
}`);
  });

  it("drops comments, including ones that span lines", () => {
    const css = classicThemes(`.theme-default {
  /* a
     b */
  --ring: red; /* trailing */
}`);
    expect(css).toBe(".theme-default {\n  --ring: red;\n}");
  });

  it("rejects input it can't carry over", () => {
    expect(() => classicThemes(".theme-sega {}")).toThrow(".theme-default");
    expect(() => classicThemes(".theme-default {\n  color: red;\n}")).toThrow(
      "--custom-property"
    );
  });
});
