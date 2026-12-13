"use client";

import { Check, Clipboard } from "lucide-react";
import { useState } from "react";

import { toast } from "@/components/ui/8bit/toast";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePackageManager } from "@/hooks/use-package-manager";
import { useUiLibrary } from "@/hooks/use-ui-library";
import {
  installCommand,
  PACKAGE_MANAGERS,
  type PackageManager,
} from "@/lib/install-command";
import {
  DEFAULT_UI_LIBRARY,
  MIGRATION_DOC,
  UI_LIBRARIES,
  UI_LIBRARY_LABELS,
} from "@/lib/registry-variants";
import { cn } from "@/lib/utils";

const COPIED_RESET_MS = 3000;

const RADIX_ANNOUNCEMENT =
  "Radix UI version is deprecated: removed in the release after next.";

const TRIGGER_CLASS =
  "rounded-none px-2 data-[state=active]:border-b-2 data-[state=active]:border-b-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none";

interface InstallationCommandsBlockProps {
  hasRadix: boolean;
  packageName: string;
}

function isPackageManager(value: string): value is PackageManager {
  return (PACKAGE_MANAGERS as readonly string[]).includes(value);
}

export function InstallationCommandsBlock({
  hasRadix,
  packageName,
}: InstallationCommandsBlockProps) {
  const [packageManager, setPackageManager] = usePackageManager();
  const [storedUi, setUi] = useUiLibrary();
  const [copied, setCopied] = useState(false);
  // Only a pick made in this block is announced, not a Radix UI pick restored
  // from storage when the page loads.
  const [picked, setPicked] = useState(false);

  // Items without a Radix UI version always install the UI SDK one, whatever
  // the reader picked on another page.
  const ui = hasRadix ? storedUi : DEFAULT_UI_LIBRARY;
  const command = installCommand(packageManager, packageName, ui);

  const handleCopy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    toast("Command copied to clipboard");

    setTimeout(() => {
      setCopied(false);
    }, COPIED_RESET_MS);
  };

  return (
    <div className="overflow-hidden border" data-ui-library={ui}>
      {hasRadix ? (
        <div className="flex items-center gap-2 border-b bg-background px-2 py-2">
          <fieldset
            aria-label="UI library"
            className="flex border-2 border-foreground"
          >
            {UI_LIBRARIES.map((library) => {
              const active = library === ui;
              return (
                <button
                  aria-pressed={active}
                  className={cn(
                    "px-2 py-1 text-xs transition-colors",
                    active
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:bg-primary/20 hover:text-foreground"
                  )}
                  key={library}
                  onClick={() => {
                    setUi(library);
                    setPicked(true);
                  }}
                  type="button"
                >
                  {UI_LIBRARY_LABELS[library]}
                </button>
              );
            })}
          </fieldset>
          <span className="sr-only" role="status">
            {picked && ui === "radix" ? RADIX_ANNOUNCEMENT : ""}
          </span>
          {ui === "radix" ? (
            <p className="min-w-0 flex-1 text-muted-foreground text-xs">
              <span className="text-destructive">Deprecated:</span> removed in
              the release after next.{" "}
              <a
                className="underline underline-offset-2 hover:text-foreground"
                href={MIGRATION_DOC}
              >
                Migrate
              </a>
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="bg-background">
        <Tabs
          onValueChange={(value) => {
            if (isPackageManager(value)) {
              setPackageManager(value);
            }
          }}
          value={packageManager}
        >
          <TabsList className="h-12 w-full justify-between rounded-none border-b bg-background px-2">
            <div>
              {PACKAGE_MANAGERS.map((manager) => (
                <TabsTrigger
                  className={TRIGGER_CLASS}
                  key={manager}
                  value={manager}
                >
                  {manager}
                </TabsTrigger>
              ))}
            </div>

            <Button
              aria-label="Copy install command"
              className="rounded-md hover:bg-primary/20"
              onClick={handleCopy}
              size="icon"
              variant="ghost"
            >
              {copied ? (
                <Check className="size-3" />
              ) : (
                <Clipboard className="size-3" />
              )}
            </Button>
          </TabsList>

          {PACKAGE_MANAGERS.map((manager) => (
            <TabsContent className="p-4 pt-2" key={manager} value={manager}>
              <div className="wrap-anywhere font-mono text-sm">
                {installCommand(manager, packageName, ui)}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </div>
  );
}
