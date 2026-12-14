import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { getThemeCode, Theme } from "@/lib/themes";

import {
  classicCode,
  classicThemes,
  OUT,
  RETRO_CSS,
  siteThemesCss,
  THEMES_TS,
  themesTs,
} from "./site-themes.mjs";

const TWO_BLOCKS = /^:root \{\n[^{}]+\}\n\n\.dark \{\n[^{}]+\}\n$/;

describe("site themes", () => {
  it("app/site-themes.generated.css is up to date (run node scripts/site-themes.mjs)", () => {
    expect(readFileSync(OUT, "utf8")).toBe(siteThemesCss());
  });

  it("lib/themes.ts is up to date (run node scripts/site-themes.mjs)", () => {
    expect(readFileSync(THEMES_TS, "utf8")).toBe(themesTs());
  });

  it("copies each theme as a closed :root block and a closed .dark block", () => {
    for (const theme of Object.values(Theme)) {
      expect(getThemeCode(theme)).toMatch(TWO_BLOCKS);
    }
  });

  it("reads a Windows (CRLF) checkout of retro-globals.css the same way", () => {
    const retro = readFileSync(RETRO_CSS, "utf8").replaceAll("\r\n", "\n");
    const crlf = retro.replaceAll("\n", "\r\n");
    expect(themesTs(crlf)).toBe(themesTs(retro));
    expect(siteThemesCss(crlf)).toBe(siteThemesCss(retro));
  });

  it("copies default from the top-level :root and .dark, which apply", () => {
    // `.theme-default { :root {} }` compiles to `.theme-default :root`, which
    // never matches, so its values must not reach the copy code.
    const code = classicCode(`:root {
  --chart-1: live;
}

.dark {
  --chart-1: live-dark;
}

.theme-default {
  :root {
    --chart-1: dead;
  }
}
`);
    expect(code.default).toBe(
      ":root {\n  --chart-1: live;\n}\n\n.dark {\n  --chart-1: live-dark;\n}\n"
    );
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
