"use client";

import { Terminal } from "lucide-react";

import { toast } from "@/components/ui/8bit/toast";
import { Button } from "@/components/ui/button";
import { usePackageManager } from "@/hooks/use-package-manager";
import { useUiLibrary } from "@/hooks/use-ui-library";
import { commandForChoices } from "@/lib/install-command";
import { DEFAULT_UI_LIBRARY } from "@/lib/registry-variants";

interface CopyCommandButtonClientProps {
  command: string;
  copyCommand: string;
  hasRadix: boolean;
}

export function CopyCommandButtonClient({
  command,
  copyCommand,
  hasRadix,
}: CopyCommandButtonClientProps) {
  const [packageManager] = usePackageManager();
  const [storedUi] = useUiLibrary();
  // Items without a Radix UI version keep the UI SDK command.
  const ui = hasRadix ? storedUi : DEFAULT_UI_LIBRARY;
  const shown = commandForChoices(command, packageManager, ui);
  const copied = commandForChoices(copyCommand, packageManager, ui);

  const copy = () => {
    navigator.clipboard.writeText(copied);
    toast("Command copied to clipboard");
  };

  const shortCommand = shown.split(" ").at(-1);

  return (
    <Button
      className="font-mono text-xs md:text-sm"
      data-ui-library={ui}
      onClick={copy}
      variant="outline"
    >
      <Terminal className="size-3 md:size-4" />
      <span className="hidden sm:block">{shown}</span>
      <span className="block sm:hidden">
        <span className="font-mono">{shortCommand}</span>
      </span>
    </Button>
  );
}
