"use client";

import { useSearchContext } from "fumadocs-ui/contexts/search";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/8bit/button";
import { SearchIcon } from "@/components/ui/8bit/icons";

/**
 * Opens the site's search dialog. It mounts only once the page is
 * interactive (the first render holds its place), and focus comes back here
 * when the dialog closes.
 */
export function SearchAction({ className }: { className?: string }) {
  const { open, setOpenSearch } = useSearchContext();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const openedHere = useRef(false);

  useEffect(() => {
    if (open || !openedHere.current) {
      return;
    }
    openedHere.current = false;
    // Radix may already have put focus back; only fill in when it didn't.
    requestAnimationFrame(() => {
      const focus = document.activeElement;
      if (!focus || focus === document.body) {
        buttonRef.current?.focus();
      }
    });
  }, [open]);

  return (
    <Button
      className={className}
      onClick={() => {
        openedHere.current = true;
        setOpenSearch(true);
      }}
      ref={buttonRef}
      type="button"
      variant="outline"
    >
      <SearchIcon />
      Search
    </Button>
  );
}
