"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

type IntentLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href" | "prefetch"
> & {
  href: string;
};

/**
 * A Link that prefetches on intent (hover, focus, touch) instead of on sight.
 * Next prefetches a static route in full, client JS included, as soon as its
 * link is on screen: the landing hero's "Open Docs" alone pulled ~600 KB of
 * docs JS into every landing visit.
 */
export function IntentLink({
  href,
  onFocus,
  onPointerEnter,
  onTouchStart,
  ...props
}: IntentLinkProps) {
  const router = useRouter();
  const prefetch = () => router.prefetch(href);

  return (
    <Link
      {...props}
      href={href}
      onFocus={(event) => {
        onFocus?.(event);
        prefetch();
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        prefetch();
      }}
      onTouchStart={(event) => {
        onTouchStart?.(event);
        prefetch();
      }}
      prefetch={false}
    />
  );
}
