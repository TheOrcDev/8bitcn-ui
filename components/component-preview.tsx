import Link from "next/link";

import { hasBehaviors } from "@/behaviors";
import { BehaviorPreview } from "@/components/behaviors/behavior-preview";
import { OpenInV0Button } from "@/components/open-in-v0-button";
import { PreviewStage } from "@/components/preview-stage";
import { Button } from "@/components/ui/button";
import {
  applyPreviewDemoHeading,
  previewShouldDemoteHeadings,
} from "@/lib/preview-demo-heading";

interface ComponentPreviewProps {
  children?: React.ReactNode;
  fullPageHref?: string;
  name: string;
  /**
   * Set by the MDX compiler (lib/component-previews.mjs): the body lives in
   * previews/<id>.js and loads on demand instead of being passed as children.
   */
  previewId?: string;
  title: string;
}

export default function ComponentPreview({
  children,
  fullPageHref,
  name,
  previewId,
  title,
}: ComponentPreviewProps) {
  const demote = previewShouldDemoteHeadings(name);
  const preview = demote ? applyPreviewDemoHeading(children) : children;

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
      <BehaviorPreview
        actions={actions}
        demote={demote}
        name={name}
        previewId={previewId}
        title={title}
      >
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
      {previewId ? (
        <PreviewStage demote={demote} id={previewId} />
      ) : (
        <div className="relative flex min-h-[400px] items-center justify-center p-10">
          {preview}
        </div>
      )}
    </div>
  );
}
