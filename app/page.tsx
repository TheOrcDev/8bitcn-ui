import type { Metadata } from "next";
import Link from "next/link";
import HomeComponentShowcase from "@/components/examples/home-component-showcase";
import { HomeSponsors } from "@/components/home-sponsors";
import { IntentLink } from "@/components/intent-link";
import { JsonLd } from "@/components/json-ld";
import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import { Separator } from "@/components/ui/8bit/separator";
import { softwareSourceCodeJsonLd, websiteJsonLd } from "@/lib/json-ld";
import { createPageMetadata } from "@/lib/metadata";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = createPageMetadata({
  path: "/",
  title: { absolute: siteConfig.title },
  description: siteConfig.description,
});

const websiteStructuredData = websiteJsonLd();
const softwareStructuredData = softwareSourceCodeJsonLd();

export default function Home() {
  return (
    <div className="mx-auto px-4">
      <JsonLd data={websiteStructuredData} />
      <JsonLd data={softwareStructuredData} />
      {/* Hero */}
      <section className="flex flex-col items-center py-8 text-center md:py-10">
        <IntentLink href="/v2">
          <Badge className="mb-6">
            v2 — 35 new blocks
            <svg
              aria-label="arrow-right"
              className="pixel-nudge-right size-7!"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="0.25"
              viewBox="0 0 256 256"
              xmlns="http://www.w3.org/2000/svg"
            >
              <title>Arrow Right</title>
              <rect height="14" rx="1" width="14" x="64" y="120" />
              <rect height="14" rx="1" width="14" x="96" y="120" />
              <rect height="14" rx="1" width="14" x="80" y="120" />
              <rect height="14" rx="1" width="14" x="112" y="120" />
              <rect height="14" rx="1" width="14" x="144" y="120" />
              <rect height="14" rx="1" width="14" x="160" y="120" />
              <rect height="14" rx="1" width="14" x="160" y="136" />
              <rect height="14" rx="1" width="14" x="144" y="152" />
              <rect height="14" rx="1" width="14" x="128" y="72" />
              <rect height="14" rx="1" width="14" x="128" y="168" />
              <rect height="14" rx="1" width="14" x="176" y="120" />
              <rect height="14" rx="1" width="14" x="160" y="104" />
              <rect height="14" rx="1" width="14" x="144" y="88" />
              <rect height="14" rx="1" width="14" x="128" y="120" />
            </svg>
          </Badge>
        </IntentLink>

        <h1 className="retro mb-4 max-w-5xl font-bold text-lg tracking-tight md:text-2xl lg:text-5xl">
          Rare Loot UI Library
        </h1>

        <p className="retro mx-auto mb-8 max-w-xl text-muted-foreground text-xs leading-relaxed">
          8-bit components and blocks that feel like a critical hit. Open
          source. Copy-paste.
        </p>

        <div className="flex w-full max-w-xs flex-col gap-4 sm:w-auto sm:max-w-none sm:flex-row">
          <Button asChild className="w-full text-xs sm:w-auto md:text-sm">
            <IntentLink href="/docs">Open Docs</IntentLink>
          </Button>
          <Button
            asChild
            className="w-full text-xs sm:w-auto md:text-sm"
            variant="outline"
          >
            <IntentLink href="/v2">Explore Blocks</IntentLink>
          </Button>
        </div>
      </section>

      <Separator />

      {/* Component Showcase */}
      <HomeComponentShowcase />

      {/* Sponsors */}
      <HomeSponsors />

      <Separator />

      {/* Submit Project */}
      <section className="py-12 text-center">
        <h2 className="retro mb-2 font-bold text-lg md:text-xl">
          Built something with 8bitcn?
        </h2>
        <p className="mx-auto mb-6 max-w-md text-muted-foreground text-xs">
          Share your project with the community. Get featured on the site.
        </p>
        <Button asChild className="text-xs" size="sm" variant="outline">
          <Link href="/submit-project">Submit Your Project</Link>
        </Button>
      </section>
    </div>
  );
}
