"use client";

import { LazyStage } from "@/components/lazy-preview";

/** Stage of a ComponentPreview card without behaviors, for a lazy preview. */
export function PreviewStage({ demote, id }: { demote: boolean; id: string }) {
  return (
    <LazyStage
      className="relative flex min-h-[400px] items-center justify-center p-10"
      demote={demote}
      id={id}
    />
  );
}
