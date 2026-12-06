"use client";

import { usePart, usePrimitive } from "@ui-sdk/react/primitive";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";
import {
  type PortalPhase,
  portalTransition,
} from "@/components/ui/8bit/primitives/portal-transition";

import "@/components/ui/8bit/styles/retro.css";

interface PortalTransitionProps {
  badge?: string;
  className?: string;
  description?: string;
  href?: string;
  hrefSecondary?: string;
  imageSrc?: string;
  /** Called once the trip through the portal lands. */
  onEnter?: () => void;
  /** Called when the trip starts ("transition") and lands ("arrived"). */
  onPhaseChange?: (phase: PortalPhase) => void;
  /** The portal image button's accessible name. Defaults to "Fast travel". */
  portalLabel?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  title?: string;
  travelingText?: string;
}

export default function PortalTransition({
  title = "Click to go through the portal",
  description = "The gateway is open. One step and you're in the next realm.",
  badge = "FAST TRAVEL",
  primaryLabel = "Enter Portal",
  secondaryLabel = "Choose Destination",
  travelingText = "Traveling...",
  href = "/docs",
  hrefSecondary = "/docs/blocks",
  imageSrc = "/images/8bit-portal.webp",
  onEnter,
  onPhaseChange,
  portalLabel = "Fast travel",
  className,
}: PortalTransitionProps) {
  const [phase, setPhase] = useState<PortalPhase>("idle");
  const traveling = phase === "transition";

  const portal = usePrimitive(portalTransition, {
    phase,
    onPhaseChange: (next) => {
      setPhase(next);
      onPhaseChange?.(next);
    },
    onEnter,
  });

  const handleEnter = () => {
    portal.api.enter();
  };

  // The portal image is the primitive's root: an agent's `enter` and a press
  // both start the trip. `aria-label` names it for the agent bridge.
  const portalButton = usePart(
    portal,
    "root",
    {},
    {
      "aria-label": portalLabel,
      className: cn(
        "group relative cursor-pointer border-0 bg-transparent p-0 transition-transform duration-300 motion-reduce:transform-none motion-reduce:transition-none",
        traveling ? "scale-110" : "hover:scale-105"
      ),
      type: "button",
      children: (
        <Image
          alt="Portal"
          className={cn(
            "pixelated transition-opacity duration-300 motion-reduce:transition-none",
            traveling && "animate-pulse motion-reduce:animate-none"
          )}
          height={220}
          sizes="220px"
          src={imageSrc}
          width={220}
        />
      ),
    },
    "button"
  );

  return (
    <div
      className={cn(
        "retro flex w-full flex-col items-center gap-6 bg-background px-4 py-16 text-center md:py-24",
        className,
      )}
    >
      {badge && (
        <Badge variant="secondary">{traveling ? travelingText : badge}</Badge>
      )}

      <h2 className="retro max-w-md font-bold text-2xl tracking-tight sm:text-3xl">
        {title}
      </h2>

      <p className="retro max-w-sm text-muted-foreground text-[9px]">
        {description}
      </p>

      {/* Portal image */}
      {imageSrc && portalButton}

      {/* CTAs */}
      <div className="flex flex-wrap justify-center gap-4">
        {href && !traveling ? (
          <Button asChild>
            <Link href={href}>{primaryLabel}</Link>
          </Button>
        ) : (
          <Button disabled={traveling} onClick={href ? undefined : handleEnter}>
            {traveling ? travelingText : primaryLabel}
          </Button>
        )}

        {secondaryLabel && hrefSecondary && (
          <Button asChild variant="outline">
            <Link href={hrefSecondary}>{secondaryLabel}</Link>
          </Button>
        )}
      </div>

      <p className="retro text-muted-foreground text-[8px]">
        {traveling ? "Opening gateway..." : "No cooldown required."}
      </p>
    </div>
  );
}
