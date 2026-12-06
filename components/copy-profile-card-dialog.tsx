"use client";

import { CopyCodeButton } from "@/components/copy-code-button";
import { Button } from "@/components/ui/8bit/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/8bit/dialog";

const INSTALL_COMMAND = "pnpm dlx shadcn@latest add @8bitcn/profile-card";

interface ProfileCardProps {
  code: string;
}

export default function CopyProfileCardDialog({ code }: ProfileCardProps) {
  const trimmedCode = code.trim();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="w-full md:w-auto">Copy Code</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Copy Profile Card</DialogTitle>
          <DialogDescription className="text-xs">
            Copy the profile card code to your clipboard.
          </DialogDescription>
        </DialogHeader>

        <p className="text-muted-foreground text-xs">
          First add all dependencies to your project.
        </p>

        <div className="relative h-max max-w-full overflow-x-auto border bg-background">
          <pre className="w-full overflow-x-auto whitespace-pre-wrap break-words bg-background p-4 font-mono text-[13px] text-foreground">
            <code>{INSTALL_COMMAND}</code>
          </pre>
          <CopyCodeButton code={INSTALL_COMMAND} />
        </div>

        <p className="text-muted-foreground text-xs">
          Then use the component in your project.
        </p>

        <div className="relative h-max max-w-full overflow-x-auto border bg-background">
          <pre className="w-full overflow-x-auto whitespace-pre-wrap break-words bg-background p-4 font-mono text-[13px] text-foreground">
            <code>{trimmedCode}</code>
          </pre>
          <CopyCodeButton code={trimmedCode} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
