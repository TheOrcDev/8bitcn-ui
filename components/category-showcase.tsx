import { Fragment } from "react";
import ComponentPreview from "@/components/component-preview";
import CopyCommandButton from "@/components/copy-command-button";
import { resolveCategoryShowcase } from "@/lib/expand-doc-source";

interface CategoryShowcaseProps {
  dir: string;
  importOrder?: string;
  slugs?: string;
}

export function CategoryShowcase({
  dir,
  slugs,
  importOrder,
}: CategoryShowcaseProps) {
  const { items } = resolveCategoryShowcase({ dir, slugs, importOrder });

  return (
    <>
      {items.map((item) => {
        const command = `pnpm dlx shadcn@latest add @8bitcn/${item.name}`;
        return (
          <Fragment key={item.name}>
            <div className={item.copyWrapperClass}>
              <CopyCommandButton command={command} copyCommand={command} />
            </div>
            <ComponentPreview
              fullPageHref={item.fullPageHref}
              name={item.name}
              previewId={item.previewId}
              title={item.title}
            />
          </Fragment>
        );
      })}
    </>
  );
}
