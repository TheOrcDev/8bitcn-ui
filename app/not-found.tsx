import type { Metadata } from "next";
import Link from "next/link";

import { ACTION_CLASS } from "@/components/not-found/frame";
import { Screensaver } from "@/components/not-found/screensaver";
import { Button } from "@/components/ui/8bit/button";
import { HomeIcon } from "@/components/ui/8bit/icons";

export const metadata: Metadata = {
  title: {
    absolute: "404 | 8bitcn/ui",
  },
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <Screensaver
      actions={
        <>
          <Button asChild className={ACTION_CLASS}>
            <Link href="/">
              <span aria-hidden="true">
                <HomeIcon />
              </span>
              Home
            </Link>
          </Button>
          <Button asChild className={ACTION_CLASS} variant="outline">
            <Link href="/docs">Docs</Link>
          </Button>
        </>
      }
      heading={
        <h1 className="font-bold text-base sm:text-xl">404 · Page not found</h1>
      }
    />
  );
}
