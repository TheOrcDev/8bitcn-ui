"use client";

import { useThemeConfig } from "@/components/active-theme";
import { SelectThemeDropdown } from "@/components/select-theme-dropdown";

export default function ThemeSelectorShowcase() {
  const { activeTheme, setActiveTheme } = useThemeConfig();

  return (
    // data-active-theme lets a behavior see the theme the page applied.
    <div className="w-full max-w-md" data-active-theme={activeTheme}>
      <SelectThemeDropdown
        activeTheme={activeTheme}
        label="Console palette"
        setActiveTheme={setActiveTheme}
      />
    </div>
  );
}
