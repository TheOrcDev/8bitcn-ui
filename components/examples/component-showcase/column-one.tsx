"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { DrawerExample } from "@/components/examples/drawer";
import ThemeSelectorShowcase from "@/components/examples/theme-selector-showcase";
import { PixelRects } from "@/components/pixel-rects";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/8bit/alert";
import { Badge } from "@/components/ui/8bit/badge";
import CharacterSheet from "@/components/ui/8bit/blocks/character-sheet";
import MainMenu from "@/components/ui/8bit/blocks/main-menu";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/8bit/dropdown-menu";

interface ColumnOneProps {
  onReady?: () => void;
}

export function ColumnOne({ onReady }: ColumnOneProps = {}) {
  useEffect(() => {
    onReady?.();
  }, [onReady]);

  return (
    <div className="flex flex-col gap-1">
      <ThemeSelectorShowcase />

      <Link href="/sponsors">
        <Card>
          <CardContent className="flex flex-col items-center p-3 md:flex-row">
            <Image
              alt="Treasure"
              className="pixelated"
              fetchPriority="high"
              height={150}
              preload
              sizes="150px"
              src="/images/8bit-treasure.webp"
              width={150}
            />
            <div className="space-y-1">
              <p className="font-bold text-sm">Become a Sponsor</p>
              <p className="text-[10px] text-muted-foreground">
                Help 8bitcn to grow
              </p>
            </div>
          </CardContent>
        </Card>
      </Link>

      <div className="mt-1.5 mb-2 flex flex-col gap-4 md:hidden">
        <Button>Button</Button>

        <DrawerExample />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">Dropdown Menu</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem>Profile</DropdownMenuItem>
              <DropdownMenuItem>Billing</DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <MainMenu />

      <div className="my-1.5">
        <Alert>
          <AlertTitle>Info</AlertTitle>
          <AlertDescription>
            Your game progress has been saved successfully.
          </AlertDescription>
        </Alert>
      </div>

      <div className="my-1.5">
        <Alert variant="destructive">
          <AlertTitle>Warning</AlertTitle>
          <AlertDescription>
            Low health! Find a health potion quickly.
          </AlertDescription>
        </Alert>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">Active Now</CardTitle>
          <svg
            className="size-6"
            fill="currentColor"
            height="50"
            stroke="currentColor"
            strokeWidth="0.25"
            viewBox="0 0 256 256"
            width="50"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>Activity</title>
            <PixelRects pixels="160,192 164,176 168,160 172,144 176,128 192,128 64,128 152,208 84,112 88,96 92,80 96,64 104,48 80,128 120,96 116,80 112,64 136,160 140,176 124,112 128,128 132,144 144,192" />
          </svg>
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">+573</div>
          <p className="text-muted-foreground text-xs">+201 since last hour</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">Subscriptions</CardTitle>
          <svg
            className="size-6"
            fill="currentColor"
            height="50"
            stroke="currentColor"
            strokeWidth="0.25"
            viewBox="0 0 256 256"
            width="50"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>User</title>
            <PixelRects pixels="64,144 96,80 144,80 192,192 176,192 64,192 48,176 48,192 192,160 176,144 192,176 48,160 96,64 112,48 128,48 144,64 144,64 112,96 128,96 80,144 96,144 112,144 128,144 144,144 160,144 80,192 96,192 112,192 128,192 144,192 160,192" />
          </svg>
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">+2350</div>
          <p className="text-muted-foreground text-xs">
            +180.1% from last month
          </p>
        </CardContent>
      </Card>

      {/* Badge Examples */}
      <Card>
        <CardHeader>
          <CardTitle className="font-medium text-sm">Player Status</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-5">
          <Badge>Level 42</Badge>
          <Badge>Warrior</Badge>
          <Badge>Critical</Badge>
          <Badge>Online</Badge>
        </CardContent>
      </Card>

      <CharacterSheet
        avatarFallback="MQ"
        characterClass="Archmage"
        characterLevel={99}
        characterName="Orc Mage"
        customSections={[
          {
            title: "Active Skills",
            content: (
              <div className="grid grid-cols-2 gap-2">
                <div className="border-2 border-border bg-muted/30 p-2 text-center">
                  <span className="text-purple-500 text-sm">Fireball</span>
                </div>
                <div className="border-2 border-border bg-muted/30 p-2 text-center">
                  <span className="text-blue-500 text-sm">Ice Storm</span>
                </div>
              </div>
            ),
          },
        ]}
        health={{ current: 300, max: 300 }}
        mana={{ current: 1500, max: 1500 }}
        secondaryStats={[
          { name: "Magic Power", value: 999 },
          { name: "Spell Speed", value: 85, isPercentage: true },
        ]}
        showAttributes={false}
        showEquipment={false}
      />
    </div>
  );
}
