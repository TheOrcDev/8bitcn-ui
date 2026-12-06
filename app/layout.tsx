import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { RootProvider } from "fumadocs-ui/provider/next";
import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import localFont from "next/font/local";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { Suspense } from "react";
import { ActiveThemeProvider } from "@/components/active-theme";
import { ModeUrlSync } from "@/components/mode-url-sync";
import { ScreenSize } from "@/components/screen-size";
import SearchDialog from "@/components/search";
import SiteFooter from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ThemeProvider } from "@/components/theme-provider";
import { sharedMetaData } from "@/lib/metadata";

import "./globals.css";

const geistSans = localFont({
  src: "./fonts/Geist-Variable-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const pressStart2P = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-press-start-2p",
  display: "swap",
  // Metric-matched monospace stand-in (app/globals.css): the generated
  // Arial-based fallback re-wraps the hero text on swap and shifts the page.
  // next/font writes these names unquoted, so a name with "2P" in it would
  // invalidate the whole font-family declaration.
  adjustFontFallback: false,
  fallback: ["Retro Pixel Fallback", "system-ui", "sans-serif"],
});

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
        className={`${geistSans.variable} ${pressStart2P.variable} flex min-h-screen flex-col antialiased`}
      >
        <NuqsAdapter>
          <RootProvider
            search={{
              SearchDialog,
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
