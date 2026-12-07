"use client";

import type { Item } from "fumadocs-core/page-tree";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { TOP_LEVEL_SECTIONS } from "@/config/nav-items";
import { useCenterActiveSidebarItem } from "@/hooks/use-center-active-sidebar-item";
import type { source } from "@/lib/source";

import { ScrollArea } from "./ui/scroll-area";

export type SidebarProps = React.ComponentProps<typeof Sidebar> & {
  tree: typeof source.pageTree;
};

export interface SidebarPageGroup {
  id: string | undefined;
  label: ReactNode;
  pages: Item[];
}

const EXCLUDED_SECTIONS = ["root:index.mdx", "root:blocks"];
const EXCLUDED_PAGES = ["/docs", "/docs/changelog"];

function SidebarLink({
  name,
  href,
  isActive,
  isCurrentPage,
  activeItemRef,
}: {
  name: ReactNode;
  href: string;
  isActive: boolean;
  isCurrentPage: boolean;
  activeItemRef: ReturnType<typeof useCenterActiveSidebarItem>["activeItemRef"];
}) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        className="relative h-[30px] 3xl:fixed:w-full w-fit 3xl:fixed:max-w-48 overflow-visible border border-transparent font-medium text-[0.8rem] after:absolute after:inset-x-0 after:-inset-y-1 after:z-0 after:rounded-md data-[active=true]:border-accent data-[active=true]:bg-accent"
        isActive={isActive}
      >
        <Link
          aria-current={isCurrentPage ? "page" : undefined}
          href={href}
          ref={isCurrentPage ? activeItemRef : undefined}
        >
          <span className="absolute inset-0 flex w-(--sidebar-width) bg-transparent" />
          {name}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

/** The docs and blocks sidebar: the Sections list, then one group per folder. */
export function SiteSidebar({
  groups,
  topFade,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  groups: SidebarPageGroup[];
  /** The top fade's gradient class; the two sidebars spell it differently. */
  topFade: "bg-gradient-to-b" | "bg-linear-to-b";
}) {
  const pathname = usePathname();
  const { activeItemRef, viewportRef } = useCenterActiveSidebarItem(pathname);
  const label = (text: ReactNode) => (
    <SidebarGroupLabel className="font-medium text-muted-foreground">
      {text}
    </SidebarGroupLabel>
  );

  return (
    <Sidebar
      className="fixed top-[calc(var(--header-height)+1px)] left-auto z-30 hidden h-[calc(100svh-var(--header-height)-1px)] overscroll-none bg-transparent lg:flex"
      collapsible="none"
      {...props}
    >
      <SidebarContent className="no-scrollbar overflow-x-hidden px-2">
        <ScrollArea className="h-[calc(90svh-50px)]" viewportRef={viewportRef}>
          <div
            className={`sticky -top-1 z-10 h-8 shrink-0 ${topFade} from-background via-background/80 to-background/50 blur-xs`}
          />
          <SidebarGroup>
            {label("Sections")}
            <SidebarGroupContent>
              <SidebarMenu>
                {TOP_LEVEL_SECTIONS.map(({ name, href }) => (
                  <SidebarLink
                    activeItemRef={activeItemRef}
                    href={href}
                    isActive={
                      href === "/docs"
                        ? pathname === href
                        : pathname.startsWith(href)
                    }
                    isCurrentPage={pathname === href}
                    key={name}
                    name={name}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          {groups.map((group) => (
            <SidebarGroup key={group.id}>
              {label(group.label)}
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {group.pages.map(({ name, url }) => (
                    <SidebarLink
                      activeItemRef={activeItemRef}
                      href={url}
                      isActive={url === pathname}
                      isCurrentPage={url === pathname}
                      key={url}
                      name={name}
                    />
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
          <div className="sticky -bottom-1 z-10 h-16 shrink-0 bg-linear-to-t from-background via-background/80 to-background/50 blur-xs" />
        </ScrollArea>
      </SidebarContent>
    </Sidebar>
  );
}

export function DocsSidebar({ tree, ...props }: SidebarProps) {
  // Root pages (Agents, Migrate to UI SDK) are listed under Sections.
  const groups = tree.children.flatMap((item) =>
    item.type === "folder" && !EXCLUDED_SECTIONS.includes(item.$id ?? "")
      ? {
          id: item.$id,
          label: item.name,
          pages: item.children.filter(
            (page): page is Item =>
              page.type === "page" &&
              !page.url.includes("/mcp") &&
              !EXCLUDED_PAGES.includes(page.url)
          ),
        }
      : []
  );

  return <SiteSidebar groups={groups} topFade="bg-gradient-to-b" {...props} />;
}
