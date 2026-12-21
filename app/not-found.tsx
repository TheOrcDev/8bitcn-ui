import type { Metadata } from "next";
import Link from "next/link";

import { Screensaver } from "@/components/not-found/screensaver";
import { Button } from "@/components/ui/8bit/button";
import { HomeIcon } from "@/components/ui/8bit/icons";

import "@/components/ui/8bit/styles/retro.css";

export const metadata: Metadata = {
  title: {
    absolute: "404 | 8bitcn/ui",
  },
  robots: {
    index: false,
    follow: true,
  },
};

// The screensaver takes the whole viewport. Everything else on the page (site
// header, footer, docs sidebar) is hidden from view, the tab order and
// assistive technology, in the server HTML, so nothing flashes or shifts.
// The screensaver drops `data-taking-over` when it unmounts, and a 404 that
// React keeps hidden (display: none) for back navigation never takes over.
const TAKE_OVER_PAGE =
  "body:has(main[data-taking-over]:not([style*=none],[style*=none] main)){overflow:hidden;visibility:hidden}main[data-taking-over]{visibility:visible}";

export default function NotFound() {
  return (
    <main
      className="fixed inset-0 z-[100] overflow-hidden bg-[#5fb8f0]"
      data-screensaver="cloud-post"
      data-taking-over=""
    >
      <style>{TAKE_OVER_PAGE}</style>
      <Screensaver />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
        <div className="retro pointer-events-auto flex items-center gap-4 border-4 border-foreground bg-card px-3 py-2 text-card-foreground sm:gap-6 sm:px-4 dark:border-ring">
          <div>
            <h1 className="font-bold text-sm">
              404<span className="sr-only"> Page not found</span>
            </h1>
            <p className="sr-only text-muted-foreground text-xs sm:not-sr-only">
              That address floated away.
            </p>
          </div>
          <Button asChild className="h-10 shrink-0" size="sm">
            <Link href="/">
              <span aria-hidden="true">
                <HomeIcon />
              </span>
              Back home
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
