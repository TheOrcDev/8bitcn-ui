"use client";

import { useDocsSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  type SharedProps,
} from "fumadocs-ui/components/dialog/search";
import { useI18n } from "fumadocs-ui/contexts/i18n";
import { PixelRects } from "@/components/pixel-rects";
import { Kbd } from "./ui/8bit/kbd";

const searchDialogItems = [
  {
    label: "Components",
    href: "/docs/components",
  },
  {
    label: "Blocks",
    href: "/docs/blocks",
  },
  {
    label: "Gaming Blocks",
    href: "/docs/blocks/gaming",
  },
  {
    label: "Themes",
    href: "/themes",
  },
];

export default function DefaultSearchDialog(props: SharedProps) {
  const { locale } = useI18n(); // (optional) for i18n
  const { search, setSearch, query } = useDocsSearch({
    type: "fetch",
    locale,
  });

  return (
    <SearchDialog
      isLoading={query.isLoading}
      onSearchChange={setSearch}
      search={search}
      {...props}
    >
      <SearchDialogOverlay />
      <SearchDialogContent className="retro mt-20 rounded-none md:mt-0">
        <SearchDialogHeader>
          <svg
            aria-label="search text-muted-foreground"
            className="size-10"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.25"
            viewBox="0 0 256 256"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>Search</title>
            <PixelRects pixels="88,56 72,72 56,88 56,104 56,120 72,136 88,152 104,152 120,152 136,136 152,120 152,104 152,88 136,72 120,56 104,56 152,152 168,168 184,184" />
          </svg>
          <SearchDialogInput />
          <SearchDialogClose>
            <Kbd>ESC</Kbd>
          </SearchDialogClose>
        </SearchDialogHeader>
        <SearchDialogList items={query.data === "empty" ? null : query.data} />

        {search ? null : (
          <div className="flex flex-col">
            {searchDialogItems.map((item) => (
              <a
                className="px-6 py-3 text-muted-foreground text-sm hover:bg-muted-foreground/30"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </SearchDialogContent>
    </SearchDialog>
  );
}
