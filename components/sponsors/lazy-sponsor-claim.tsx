"use client";

import { type ComponentType, useEffect, useState } from "react";

import { useNearViewport } from "@/hooks/use-near-viewport";
import type { SponsorTier } from "@/lib/creem";
import { cn } from "@/lib/utils";

interface LazySponsorClaimProps {
  className?: string;
  labelClassName?: string;
  text: string;
  textClassName?: string;
  tier: SponsorTier;
}

type SponsorClaimComponent = ComponentType<LazySponsorClaimProps>;

let sponsorClaim: Promise<SponsorClaimComponent> | undefined;
const loadSponsorClaim = () => {
  sponsorClaim ??= import("../sponsor-claim").then(
    (module) => module.default as SponsorClaimComponent
  );
  sponsorClaim.catch(() => {
    sponsorClaim = undefined; // Let a later mount retry.
  });
  return sponsorClaim;
};

export function LazySponsorClaim({
  className,
  labelClassName,
  text,
  textClassName,
  tier,
}: LazySponsorClaimProps) {
  const { isNearViewport, ref } = useNearViewport<HTMLSpanElement>("600px 0px");
  const [SponsorClaim, setSponsorClaim] =
    useState<SponsorClaimComponent | null>(null);

  useEffect(() => {
    if (!isNearViewport) {
      return;
    }
    let cancelled = false;
    loadSponsorClaim().then(
      (component) => {
        if (!cancelled) {
          setSponsorClaim(() => component);
        }
      },
      () => {
        // Keep the placeholder if the chunk fails to load.
      }
    );
    return () => {
      cancelled = true;
    };
  }, [isNearViewport]);

  if (SponsorClaim) {
    return (
      <SponsorClaim
        className={className}
        labelClassName={labelClassName}
        text={text}
        textClassName={textClassName}
        tier={tier}
      />
    );
  }

  // Stays until the checkout chunk is ready, so the slot never collapses.
  return (
    <span
      aria-disabled="true"
      className={cn("block", className, labelClassName)}
      data-sponsor-claim-placeholder={tier}
      ref={ref}
    >
      <span className={textClassName}>{text}</span>
    </span>
  );
}
