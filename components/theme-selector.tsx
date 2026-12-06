import { highlightCode } from "@/lib/highlight-code";
import { getThemeCode, Theme } from "@/lib/themes";

import {
  type HighlightedThemeCode,
  ThemeSelectorClient,
} from "./theme-selector-client";

export async function ThemeSelector() {
  const entries = await Promise.all(
    Object.values(Theme).map(async (theme) => {
      const code = (getThemeCode(theme) ?? "").trim();
      const html = await highlightCode(code, "css");
      return [theme, { code, html }] as const;
    })
  );

  const highlightedThemes = Object.fromEntries(entries) as Record<
    Theme,
    HighlightedThemeCode
  >;

  return <ThemeSelectorClient highlightedThemes={highlightedThemes} />;
}
