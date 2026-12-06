"use client";

import { CopyCodeButton } from "@/components/copy-code-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/8bit/dialog";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/themes";

import { useThemeConfig } from "./active-theme";
import { SelectThemeDropdown } from "./select-theme-dropdown";
import { ScrollArea } from "./ui/8bit/scroll-area";

export interface HighlightedThemeCode {
  code: string;
  html: string;
}

interface ThemeSelectorClientProps {
  highlightedThemes: Record<Theme, HighlightedThemeCode>;
}

export function ThemeSelectorClient({
  highlightedThemes,
}: ThemeSelectorClientProps) {
  const { activeTheme, setActiveTheme } = useThemeConfig();
  const current = highlightedThemes[activeTheme];

  return (
    <div className="flex items-center justify-between gap-2 border-y border-dashed p-5">
      <div className="w-64">
        <SelectThemeDropdown
          activeTheme={activeTheme}
          setActiveTheme={setActiveTheme}
        />
      </div>

      <Dialog>
        <DialogTrigger asChild>
          <Button>Copy</Button>
        </DialogTrigger>
        <DialogContent>
          <ScrollArea className="max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Theme</DialogTitle>
              <DialogDescription>
                Copy and paste the following code into your CSS file.
              </DialogDescription>
            </DialogHeader>

            <div className="relative h-max max-w-full overflow-x-auto border bg-background">
              <div
                className="w-full text-[13px] [&>pre]:overflow-x-auto [&>pre]:whitespace-pre-wrap [&>pre]:break-words [&>pre]:bg-background [&>pre]:p-4 [&>pre]:text-foreground"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki generates sanitized syntax-highlighted HTML on the server
                dangerouslySetInnerHTML={{ __html: current.html }}
              />
              <CopyCodeButton code={current.code} />
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
}
