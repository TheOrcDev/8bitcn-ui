import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { RootProvider } from "fumadocs-ui/provider/next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Suspense } from "react";
import { ActiveThemeProvider } from "@/components/active-theme";
import { ModeUrlSync } from "@/components/mode-url-sync";
import { ScreenSize } from "@/components/screen-size";
import SearchDialog from "@/components/search-lazy";
import SiteFooter from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { sharedMetaData } from "@/lib/metadata";

import "./globals.css";

export const metadata: Metadata = {
  ...sharedMetaData,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} flex min-h-screen flex-col antialiased`}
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
