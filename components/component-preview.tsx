import Link from "next/link";

import { hasBehaviors } from "@/behaviors";
import { BehaviorPreview } from "@/components/behaviors/behavior-preview";
import { OpenInV0Button } from "@/components/open-in-v0-button";
import { Button } from "@/components/ui/button";
import {
  applyPreviewDemoHeading,
  previewShouldDemoteHeadings,
} from "@/lib/preview-demo-heading";

interface ComponentPreviewProps {
  children: React.ReactNode;
  fullPageHref?: string;
  name: string;
  title: string;
}

export default function ComponentPreview({
  children,
  fullPageHref,
  name,
  title,
}: ComponentPreviewProps) {
  const preview = previewShouldDemoteHeadings(name)
    ? applyPreviewDemoHeading(children)
    : children;

  const actions = (
    <>
      {fullPageHref ? (
        <Button asChild size="sm" variant="outline">
          <Link href={fullPageHref}>View full page</Link>
        </Button>
      ) : null}
      <OpenInV0Button className="w-fit" name={name} />
    </>
  );

  // Items with behaviors/<name>.behaviors.ts get the ▶ Test button and player.
  if (hasBehaviors(name)) {
    return (
      <BehaviorPreview actions={actions} name={name} title={title}>
        {preview}
      </BehaviorPreview>
    );
  }

  return (
    <div className="relative flex min-h-[450px] flex-col gap-4 rounded-lg border p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-muted-foreground text-sm sm:pl-3">{title}</h2>

        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      </div>
      <div className="relative flex min-h-[400px] items-center justify-center p-10">
        {preview}
      </div>
    </div>
  );
}
