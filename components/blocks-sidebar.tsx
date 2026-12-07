"use client";

import type { Item, Node } from "fumadocs-core/page-tree";
import { type SidebarProps, SiteSidebar } from "@/components/docs-sidebar";

const EXCLUDED_PAGES = ["/docs/blocks"];

// Category labels, in sidebar order; other categories follow them.
const CATEGORY_LABELS: Record<string, string> = {
  gaming: "🎮 Gaming",
  authentication: "🔐 Authentication",
  dashboard: "📊 Dashboard",
  calendar: "📅 Calendar",
  charts: "📈 Charts",
};
const CATEGORY_ORDER = Object.keys(CATEGORY_LABELS);

const nameOf = (node: Node) => (typeof node.name === "string" ? node.name : "");
const orderOf = (node: Node) => {
  const index = CATEGORY_ORDER.indexOf(nameOf(node).toLowerCase());
  return index === -1 ? CATEGORY_ORDER.length : index;
};

export function BlocksSidebar({ tree, ...props }: SidebarProps) {
  const blocksFolder = tree.children.find(
    (item) => item.type === "folder" && nameOf(item).toLowerCase() === "blocks"
  );
  const categories =
    blocksFolder?.type === "folder"
      ? [...blocksFolder.children].sort((a, b) => orderOf(a) - orderOf(b))
      : [];
  const groups = categories.flatMap((category) => {
    if (category.type !== "folder") {
      return [];
    }
    const key = nameOf(category).toLowerCase();
    return {
      id: category.$id,
      label: CATEGORY_LABELS[key] || nameOf(category),
      // Skip index pages.
      pages: category.children.filter(
        (page): page is Item =>
          page.type === "page" &&
          !EXCLUDED_PAGES.includes(page.url) &&
          !page.url.endsWith(`/${key}`)
      ),
    };
  });

  return <SiteSidebar groups={groups} topFade="bg-linear-to-b" {...props} />;
}
