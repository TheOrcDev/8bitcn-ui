"use client";

import {
  type PartProps,
  usePart,
  usePrimitive,
} from "@ui-sdk/react/primitive";
import {
  Calendar,
  Home,
  Inbox,
  PanelLeftIcon,
  Search,
  Settings,
} from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

import {
  sidebar,
  type SidebarOptions,
} from "@/components/ui/8bit/primitives/sidebar";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import "@/components/ui/8bit/styles/retro.css";

type SidebarNavProps = SidebarOptions &
  Omit<PartProps<"div">, "defaultValue" | "value">;

/**
 * Makes a sidebar agent-drivable: whether it's expanded, and which nav entry
 * is active. Name it with `aria-label`. Pass shadcn's `open` and `setOpen`
 * (from `useSidebar()`, or your `SidebarProvider` state) as `open` and
 * `onOpenChange`; put `SidebarNavTrigger` and `SidebarNavItem` inside it.
 */
export function SidebarNav({
  defaultOpen,
  defaultValue,
  items,
  onOpenChange,
  onValueChange,
  open,
  value,
  ...props
}: SidebarNavProps) {
  const handle = usePrimitive(sidebar, {
    defaultOpen,
    defaultValue,
    items,
    onOpenChange,
    onValueChange,
    open,
    value,
  });
  return usePart(handle, "root", {}, props, "div");
}

const triggerClasses =
  "inline-flex size-7 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium text-sm outline-none transition-all hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 dark:hover:bg-accent/50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:pointer-events-none [&_svg]:shrink-0";

// shadcn's SidebarTrigger marks, for styles and tests that look for them.
const triggerDataProps = {
  "data-sidebar": "trigger",
  "data-slot": "sidebar-trigger",
};

/**
 * Expands and collapses the sidebar, like shadcn's `SidebarTrigger`. On a
 * phone it opens shadcn's sheet instead. Render it inside `SidebarNav` and
 * `SidebarProvider`.
 */
export function SidebarNavTrigger({
  className,
  onClick,
  ...props
}: Omit<PartProps<"button">, "children">) {
  const { isMobile, toggleSidebar } = useSidebar();

  return usePart(
    sidebar,
    "trigger",
    {},
    {
      className: cn(triggerClasses, className),
      ...triggerDataProps,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        onClick?.(event);
        if (isMobile) {
          // The phone sheet has its own open state; skip the primitive's toggle.
          event.preventDefault();
          toggleSidebar();
        }
      },
      type: "button",
      ...props,
      children: (
        <>
          <PanelLeftIcon />
          <span className="sr-only">Toggle Sidebar</span>
        </>
      ),
    },
    "button"
  );
}

/**
 * A nav entry: pressing it makes it the active one. Wrap it in shadcn's
 * `SidebarMenuButton asChild` or `SidebarMenuSubButton asChild` for the look,
 * and give it `render={<a href="…" />}` for a link.
 */
export function SidebarNavItem({
  value,
  ...props
}: { value: string } & Omit<PartProps<"button">, "value">) {
  return usePart(sidebar, "item", { value }, props, "button");
}

// Menu items.
const items = [
  {
    title: "Home",
    url: "#",
    icon: Home,
  },
  {
    title: "Inbox",
    url: "#",
    icon: Inbox,
  },
  {
    title: "Calendar",
    url: "#",
    icon: Calendar,
  },
  {
    title: "Search",
    url: "#",
    icon: Search,
  },
  {
    title: "Settings",
    url: "#",
    icon: Settings,
  },
];

const itemTitles = items.map((item) => item.title);

export function AppSidebar() {
  const { open, setOpen } = useSidebar();
  const [active, setActive] = useState<string | null>(null);

  return (
    <Sidebar
      className={`${"retro"} border-r-4 border-foreground dark:border-ring`}
    >
      <SidebarNav
        aria-label="Application sidebar"
        items={itemTitles}
        onOpenChange={setOpen}
        onValueChange={setActive}
        open={open}
        render={<SidebarContent />}
        value={active}
      >
        <SidebarGroup>
          <SidebarGroupLabel>Application</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={active === item.title}
                  >
                    <SidebarNavItem
                      render={<a href={item.url} />}
                      value={item.title}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </SidebarNavItem>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarNav>
    </Sidebar>
  );
}
