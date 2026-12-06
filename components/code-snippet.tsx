import { isValidElement, type ReactNode } from "react";
import { CopyCodeButton } from "@/components/copy-code-button";
import { highlightCode } from "@/lib/highlight-code";
import { cn } from "@/lib/utils";

function getTextContent(node: ReactNode): string {
  if (typeof node === "string") {
    return node;
  }
  if (typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(getTextContent).join("");
  }
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode };
    if (props.children) {
      return getTextContent(props.children);
    }
  }
  return "";
}

export default async function CodeSnippet({
  children,
  language = "jsx",
  className,
}: {
  children: ReactNode;
  language?: string;
  className?: string;
}) {
  const codeContent = (
    typeof children === "string" ? children : getTextContent(children)
  ).trim();
  const html = await highlightCode(codeContent, language);

  return (
    <div
      className={cn(
        "relative h-max max-w-full overflow-x-auto border bg-background",
        className
      )}
    >
      <div
        className="w-full text-[13px] [&>pre]:overflow-x-auto [&>pre]:whitespace-pre-wrap [&>pre]:break-words [&>pre]:bg-background [&>pre]:p-4 [&>pre]:text-foreground"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki generates sanitized syntax-highlighted HTML on the server
        dangerouslySetInnerHTML={{ __html: html }}
      />
      <CopyCodeButton code={codeContent} />
    </div>
  );
}
