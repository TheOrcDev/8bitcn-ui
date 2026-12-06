"use client";

import { Check, Clipboard } from "lucide-react";
import { useState } from "react";
import { toast } from "@/components/ui/8bit/toast";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const COPIED_RESET_MS = 3000;

interface CopyCodeButtonProps {
  className?: string;
  code: string;
}

export function CopyCodeButton({ code, className }: CopyCodeButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, COPIED_RESET_MS);

    toast("Copied to clipboard");
  };

  return (
    <Button
      aria-label="Copy code"
      className={cn(
        "absolute top-2 right-2 z-10 rounded-md hover:bg-accent hover:text-accent-foreground",
        className
      )}
      onClick={handleCopy}
      type="button"
      variant="ghost"
    >
      {copied ? <Check className="size-3" /> : <Clipboard className="size-3" />}
    </Button>
  );
}
