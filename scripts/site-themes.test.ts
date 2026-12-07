import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { Theme } from "@/lib/themes";

import { OUT, siteThemesCss } from "./site-themes.mjs";

describe("site themes", () => {
  it("app/site-themes.generated.css is up to date (run node scripts/site-themes.mjs)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(siteThemesCss());
  });

  it("has a class for every theme the picker offers", () => {
    const classes = [...siteThemesCss().matchAll(/^\.theme-([a-z-]+) \{/gm)];
    expect(classes.map((m) => m[1]).sort()).toEqual(
      Object.values(Theme).sort()
    );
  });
});
