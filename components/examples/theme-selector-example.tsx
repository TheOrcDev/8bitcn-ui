import { ThemeSelectorLoader } from "@/components/examples/theme-selector-loader";
import { hasRadixVersion } from "@/lib/radix-items";

/** The theme-selector docs example, loaded only on that page. */
export default function ThemeSelectorExample() {
  return <ThemeSelectorLoader hasRadix={hasRadixVersion("theme-selector")} />;
}
