import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/8bit/badge";
import { Button } from "@/components/ui/8bit/button";

import "@/components/ui/8bit/styles/retro.css";

interface HeroBadge {
  label: string;
  variant?: "default" | "destructive" | "outline" | "secondary";
}

interface HeroAction {
  href?: string;
  label: string;
  onClick?: () => void;
  variant?: "default" | "destructive" | "ghost" | "outline" | "secondary";
}

interface Hero2Props {
  actions?: HeroAction[];
  badges?: HeroBadge[];
  children?: ReactNode;
  className?: string;
  description?: string;
  headingAs?: "h1" | "h2" | "h3";
  subtitle?: string;
  title: string;
  visual?: ReactNode;
}

export default function Hero2({
  title,
  subtitle,
  description,
  actions = [],
  badges = [],
  className,
  children,
  headingAs: Heading = "h1",
  visual,
}: Hero2Props) {
  return (
    <section
      className={cn(
        "relative w-full overflow-hidden px-4 py-16 md:py-24",
        className,
      )}
    >
      <div className="relative mx-auto flex max-w-5xl flex-col gap-8 md:flex-row md:items-center md:gap-12">
        {/* Text side */}
        <div className="flex-1">
          {/* Badges */}
          {badges.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-4">
              {badges.map((badge) => (
                <Badge key={badge.label} variant={badge.variant}>
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}

          {/* Title */}
          <Heading className="retro mb-4 font-bold text-3xl tracking-tight md:text-5xl">
            {title}
          </Heading>

          {/* Subtitle */}
          {subtitle && (
            <p className="retro mb-4 text-muted-foreground text-xs md:text-sm">
              {subtitle}
            </p>
          )}

          {/* Description */}
          {description && (
            <p className="mb-8 text-muted-foreground retro text-[9px] leading-relaxed">
              {description}
            </p>
          )}

          {/* Actions */}
          {actions.length > 0 && (
            <div className="flex flex-wrap gap-4">
              {actions.map((action) =>
                action.href ? (
                  <Button asChild key={action.label} variant={action.variant}>
                    <Link href={action.href}>{action.label}</Link>
                  </Button>
                ) : (
                  <Button
                    key={action.label}
                    onClick={action.onClick}
                    variant={action.variant}
                  >
                    {action.label}
                  </Button>
                ),
              )}
            </div>
          )}

          {children}
        </div>

        {/* Visual side */}
        {visual ? (
          <div className="w-full h-full">{visual}</div>
        ) : (
          <img
            src="/images/8bit-orc.webp"
            alt="Hero 2"
            width={512}
            height={512}
            className="w-full h-full object-cover"
            loading="lazy"
            decoding="async"
          />
        )}
      </div>
    </section>
  );
}
