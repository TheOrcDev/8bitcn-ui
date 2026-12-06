import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Suspense } from "react";
import { preload } from "react-dom";
import { ActiveThemeProvider } from "@/components/active-theme";
import { ModeUrlSync } from "@/components/mode-url-sync";
import { ScreenSize } from "@/components/screen-size";
import SearchDialog from "@/components/search-lazy";
import SiteFooter from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { sharedMetaData } from "@/lib/metadata";

import "./globals.css";
import "./fonts/press-start-2p.css";

const geistSans = localFont({
  src: "./fonts/Geist-Variable-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

// Press Start 2P is declared in ./fonts/press-start-2p.css under its own name,
// which retro.css and the themes use, with a metric-matched fallback face
// (app/globals.css) so text doesn't re-wrap when it swaps in. Only the Latin
// subset is preloaded.
const PRESS_START_2P_LATIN = "/fonts/press-start-2p/v16-latin.woff2";

export const metadata: Metadata = {
  ...sharedMetaData,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  preload(PRESS_START_2P_LATIN, {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  });

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} flex min-h-screen flex-col antialiased`}
      >
        <NuqsAdapter>
          <RootProvider
            search={{
              SearchDialog,
              // Mount (and so load) the dialog on first open, not on every page.
              preload: false,
            }}
          >
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              disableTransitionOnChange
              enableSystem
            >
              <ActiveThemeProvider>
                <Suspense fallback={null}>
                  <ModeUrlSync />
                </Suspense>
                <SiteHeader />
                <div className="mx-auto w-full max-w-[1400px] flex-1 border-r border-l border-dashed">
                  {children}
                </div>
                <SiteFooter />
                <Analytics />
                <SpeedInsights />
                {process.env.APP_ENV === "development" && <ScreenSize />}
              </ActiveThemeProvider>
            </ThemeProvider>
          </RootProvider>
        </NuqsAdapter>
      </body>
    </html>
  );
}
