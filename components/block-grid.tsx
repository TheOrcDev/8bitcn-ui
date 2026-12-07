import type { ReactNode } from "react";
import {
  BLOCK_CARD_CLASS,
  BLOCK_CARD_DESC_SM_CLASS,
  BLOCK_CARD_DESC_XS_CLASS,
  BLOCK_CARD_TITLE_CLASS,
  BLOCK_GRID_CLASS,
  resolveBlockGridCards,
} from "@/lib/expand-doc-source";

interface BlockGridProps {
  children?: ReactNode;
  dir?: string;
  exclude?: string;
  format?: "default" | "inline" | "multiline";
  slugs?: string;
}

export function BlockGrid({ children, dir, exclude, slugs }: BlockGridProps) {
  const cards = resolveBlockGridCards({ dir, exclude, slugs });

  return (
    <div className={BLOCK_GRID_CLASS}>
      {cards.map((card) => {
        const descClass =
          card.size === "xs"
            ? BLOCK_CARD_DESC_XS_CLASS
            : BLOCK_CARD_DESC_SM_CLASS;
        const linkProps = { href: card.href, className: BLOCK_CARD_CLASS };
        return (
          <a key={card.href} {...linkProps}>
            <h4 className={BLOCK_CARD_TITLE_CLASS}>{card.title}</h4>
            <p className={descClass}>{card.description}</p>
          </a>
        );
      })}
      {children}
    </div>
  );
}
