"use client";

import Image from "next/image";
import { type ComponentType, useEffect, useState } from "react";

import { useNearViewport } from "@/hooks/use-near-viewport";

import type { MythicSponsorProps } from "../mythic-sponsor";

// three.js only downloads once the sponsor is close to the viewport.
let mythicSponsor: Promise<ComponentType<MythicSponsorProps>> | undefined;
const loadMythicSponsor = () => {
  mythicSponsor ??= import("../mythic-sponsor").then(
    (module) => module.default as ComponentType<MythicSponsorProps>
  );
  mythicSponsor.catch(() => {
    mythicSponsor = undefined; // Let a later mount retry.
  });
  return mythicSponsor;
};

interface LazyMythicSponsorProps {
  alt: string;
  className?: string;
  height?: number;
  pixelSize?: number;
  scale?: number;
  src: string;
  width?: number;
}

export function LazyMythicSponsor({
  alt,
  className,
  height = 250,
  pixelSize,
  scale,
  src,
  width = 250,
}: LazyMythicSponsorProps) {
  const { isNearViewport, ref } = useNearViewport("600px 0px");
  const [MythicSponsor, setMythicSponsor] =
    useState<ComponentType<MythicSponsorProps> | null>(null);

  useEffect(() => {
    if (!isNearViewport) {
      return;
    }
    let cancelled = false;
    loadMythicSponsor().then(
      (component) => {
        if (!cancelled) {
          setMythicSponsor(() => component);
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

  // The plain logo stays until the foil can draw, so it never blinks out.
  const logo = (
    <Image
      alt={alt}
      className={className}
      height={height}
      src={src}
      width={width}
    />
  );

  return (
    <div className="h-full w-full" ref={ref}>
      {MythicSponsor ? (
        <MythicSponsor
          className={className}
          fallback={logo}
          height={height}
          pixelSize={pixelSize}
          scale={scale}
          src={src}
          width={width}
        />
      ) : (
        logo
      )}
    </div>
  );
}
