import type { ThemeRegistration } from "shiki";

// Custom Shiki theme that uses CSS variables from the active 8bitcn theme
// so build-time / server-highlighted code adapts to every theme and light/dark mode.
export const retroCodeTheme: ThemeRegistration = {
  name: "custom-theme",
  type: "dark",
  colors: {
    "editor.background": "var(--background)",
    "editor.foreground": "var(--foreground)",
  },
  tokenColors: [
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: {
        foreground: "var(--muted-foreground)",
        fontStyle: "italic",
      },
    },
    {
      scope: ["string", "string.quoted"],
      settings: {
        foreground: "var(--foreground)",
      },
    },
    {
      scope: [
        "keyword",
        "keyword.control",
        "keyword.operator",
        "keyword.other",
      ],
      settings: {
        foreground: "var(--primary)",
        fontStyle: "bold",
      },
    },
    {
      scope: ["variable", "variable.other", "variable.parameter"],
      settings: {
        foreground: "var(--foreground)",
      },
    },
    {
      scope: ["entity.name.function", "support.function"],
      settings: {
        foreground: "var(--chart-3)",
      },
    },
    {
      scope: ["constant", "constant.numeric", "constant.language"],
      settings: {
        foreground: "var(--chart-4)",
      },
    },
    {
      scope: ["entity.name.type", "entity.name.class"],
      settings: {
        foreground: "var(--chart-5)",
        fontStyle: "bold",
      },
    },
    {
      scope: ["punctuation", "punctuation.separator", "punctuation.terminator"],
      settings: {
        foreground: "var(--muted-foreground)",
      },
    },
    {
      scope: ["meta.brace", "punctuation.section.brackets"],
      settings: {
        foreground: "var(--border)",
      },
    },
    {
      scope: ["text", "source"],
      settings: {
        foreground: "var(--foreground)",
      },
    },
  ],
};
