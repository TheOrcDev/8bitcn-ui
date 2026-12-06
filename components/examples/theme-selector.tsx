import CodeSnippet from "@/components/code-snippet";
import { ThemeSelectorControlsLoader } from "@/components/examples/theme-selector-loader";
import InstallationCommands from "@/components/installation-commands";

import { Separator } from "../ui/8bit/separator";

export default function ThemeSelectorExample() {
  return (
    <div className="space-y-8">
      <ThemeSelectorControlsLoader />

      <h3 className="font-bold text-lg">Installation</h3>

      <Separator />

      <InstallationCommands packageName="theme-selector" />

      {/* Usage Examples */}
      <div className="space-y-4">
        <h4 className="font-medium text-md">Put it in your layout</h4>

        <CodeSnippet>
          {`import { ActiveThemeProvider } from "@/components/active-theme"

// You can also overwrite your globals.css file
import "./retro-globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    ...
    <ActiveThemeProvider>
      {children}
    </ActiveThemeProvider>
    ...
  )
}`}
        </CodeSnippet>

        <h4 className="font-medium text-md">Usage Examples</h4>
        <div className="space-y-4">
          <CodeSnippet>
            {`import { SelectThemeDropdown } from "@/components/select-theme-dropdown";
          
  export default function Component() {
  const { activeTheme, setActiveTheme } = useThemeConfig();

  return (
    <SelectThemeDropdown
      activeTheme={activeTheme}
      setActiveTheme={setActiveTheme}
    />
  )
}`}
          </CodeSnippet>

          <h4 className="font-medium text-md">Custom With Button</h4>

          <CodeSnippet>
            {`import { useThemeConfig } from "@/components/active-theme"
import { Theme } from "@/lib/themes"

function MyComponent() {
  const { activeTheme, setActiveTheme } = useThemeConfig()
  
  return (
    <div>
      <p>Current theme: {activeTheme}</p>
      <button onClick={() => setActiveTheme(Theme.Sega)}>
        Switch to Sega
      </button>
    </div>
  )
}`}
          </CodeSnippet>
        </div>
      </div>
    </div>
  );
}
