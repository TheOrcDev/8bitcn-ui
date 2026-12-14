import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";

const defaultOgImage = {
  url: siteConfig.ogImage,
  width: 2404,
  height: 1260,
  alt: "8bitcn/ui retro UI library preview",
} as const;

export const sharedMetaData = {
  title: {
    default: siteConfig.title,
    template: "%s - 8bitcn/ui",
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.creator, url: "https://orcdev.com" }],
  creator: siteConfig.creator,
  publisher: siteConfig.creator,
  keywords: [
    "8bitcn",
    "retro UI library",
    "8-bit components",
    "shadcn/ui",
    "React components",
    "Next.js components",
    "game UI",
  ],
  openGraph: {
    title: siteConfig.title,
    description: siteConfig.description,
    siteName: siteConfig.name,
    type: "website",
    images: [defaultOgImage],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
    creator: "@theorcdev",
  },
} satisfies Metadata;

type PageMetadataInput = {
  path: string;
  title: NonNullable<Metadata["title"]>;
  description: string;
  openGraph?: Metadata["openGraph"];
  twitter?: Metadata["twitter"];
} & Omit<
  Metadata,
  "title" | "description" | "alternates" | "openGraph" | "twitter"
>;

export function createPageMetadata({
  path,
  title,
  description,
  openGraph,
  twitter,
  ...rest
}: PageMetadataInput): Metadata {
  const stringTitle = typeof title === "string" ? title : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      ...(stringTitle ? { title: stringTitle } : {}),
      description,
      url: path,
      images: [defaultOgImage],
      ...openGraph,
    },
    twitter: {
      card: "summary_large_image",
      ...(stringTitle ? { title: stringTitle } : {}),
      description,
      images: [siteConfig.ogImage],
      ...twitter,
    },
    ...rest,
  };
}

export const profileCreatorMetaData = "/assets/8bitcn-profile-creator.png";
