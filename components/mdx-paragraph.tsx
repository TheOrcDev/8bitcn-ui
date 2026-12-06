import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Markdown paragraphs in docs MDX, also inside lazy previews (previews/). */
export function MdxParagraph({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn("leading-relaxed [&:not(:first-child)]:mt-6", className)}
      {...props}
    />
  );
}
