"use client";

import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  SidebarNav,
  SidebarNavItem,
  SidebarNavTrigger,
} from "@/components/ui/8bit/blocks/sidebar";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@/components/ui/sidebar";

interface SidebarExampleMenu {
  imgSrc: string;
  subMenus: string[];
  title: string;
}

const menus: SidebarExampleMenu[] = [
  {
    imgSrc: "/icons/sword.png",
    title: "Weapons",
    subMenus: ["Ironfang", "Stormcleaver", "Duskblade"],
  },
  {
    imgSrc: "/icons/shield.png",
    title: "Shields",
    subMenus: ["Mirrorwall", "Hearthguard", "Oathkeeper"],
  },
  {
    imgSrc: "/images/goblin.webp",
    title: "Monsters",
    subMenus: ["Goblin", "Giant", "Dragon"],
  },
];

const entries = menus.flatMap((menu) => menu.subMenus);

export function SidebarExample() {
  const [open, setOpen] = useState(true);
  const [active, setActive] = useState<string | null>(null);

  return (
    <SidebarNav
      aria-label="Lore sidebar"
      items={entries}
      onOpenChange={setOpen}
      onValueChange={setActive}
      open={open}
      style={{
        border: "1px var(--border) solid",
        width: "100%",
      }}
      value={active}
    >
      <SidebarProvider
        onOpenChange={setOpen}
        open={open}
        style={{
          minHeight: 350,
          maxHeight: 350,
        }}
      >
        <Sidebar
          collapsible="icon"
          style={{
            position: "relative",
            maxHeight: 350,
            overflowY: "auto",
          }}
        >
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Lore</SidebarGroupLabel>
              <SidebarMenu>
                {menus.map((menu) => (
                  <CollapsibleSidebarMenu
                    active={active}
                    key={menu.title}
                    menu={menu}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>
          <SidebarNavTrigger />
        </SidebarInset>
      </SidebarProvider>
    </SidebarNav>
  );
}

function CollapsibleSidebarMenu({
  active,
  menu,
}: {
  active: string | null;
  menu: SidebarExampleMenu;
}) {
  return (
    <Collapsible render={<SidebarMenuItem />}>
      <CollapsibleTrigger render={<SidebarMenuButton />}>
        <Image
          alt=""
          height={16}
          sizes="16px"
          src={menu.imgSrc}
          style={{ width: "16px" }}
          width={16}
        />
        <span>{menu.title}</span>
        <ChevronDown className="ml-auto" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <SidebarMenuSub>
          {menu.subMenus.map((subMenu) => (
            <SidebarMenuSubItem key={subMenu}>
              <SidebarMenuSubButton asChild isActive={active === subMenu}>
                <SidebarNavItem className="w-full" value={subMenu}>
                  {subMenu}
                </SidebarNavItem>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
        </SidebarMenuSub>
      </CollapsiblePanel>
    </Collapsible>
  );
}
