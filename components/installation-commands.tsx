import { InstallationCommandsBlock } from "@/components/installation-commands-block";
import { hasRadixVersion } from "@/lib/radix-items";

interface InstallationCommandsProps {
  packageName: string;
}

/**
 * The `shadcn add` command for a docs page, with package-manager tabs and a
 * "UI SDK | Radix UI" switch on items that have a Radix UI version.
 */
export default function InstallationCommands({
  packageName,
}: InstallationCommandsProps) {
  return (
    <InstallationCommandsBlock
      hasRadix={hasRadixVersion(packageName)}
      packageName={packageName}
    />
  );
}
