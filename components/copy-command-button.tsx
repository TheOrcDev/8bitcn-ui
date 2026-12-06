import { CopyCommandButtonClient } from "@/components/copy-command-button-client";
import { commandItemName } from "@/lib/install-command";
import { hasRadixVersion } from "@/lib/radix-items";

interface CopyCommandButtonProps {
  command: string;
  copyCommand: string;
}

/**
 * The install shortcut at the top of a docs page. On items with a Radix UI
 * version it follows the reader's "UI SDK | Radix UI" pick.
 */
export default function CopyCommandButton({
  command,
  copyCommand,
}: CopyCommandButtonProps) {
  const name = commandItemName(copyCommand);

  return (
    <CopyCommandButtonClient
      command={command}
      copyCommand={copyCommand}
      hasRadix={name !== null && hasRadixVersion(name)}
    />
  );
}
