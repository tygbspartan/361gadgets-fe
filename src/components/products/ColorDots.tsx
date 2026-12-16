"use client";

import Link from "next/link";

/*
 * Colour picker as small dots, with the picked colour's name beside them.
 * Used where a coloured product can be added to the cart without opening its
 * page (product cards, the wishlist panel): the cart needs a colour.
 */

export interface DotColor {
  id: number;
  name: string;
  hexCode: string | null;
  stockQuantity: number;
}

/** The colour to start with: the first one in stock, else the first. */
export function defaultColorId(colors: DotColor[] | undefined): number | null {
  if (!colors?.length) return null;
  return (colors.find((c) => c.stockQuantity > 0) ?? colors[0]).id;
}

export default function ColorDots({
  colors,
  value,
  onChange,
  max = 5,
  moreHref,
  dotClassName = "h-3.5 w-3.5",
  nameClassName = "text-[12px]",
  className = "",
}: {
  colors: DotColor[];
  value: number | null;
  onChange: (id: number) => void;
  /** Dots shown before "+N". */
  max?: number;
  /** Where "+N" links (the product page). */
  moreHref?: string;
  dotClassName?: string;
  nameClassName?: string;
  className?: string;
}) {
  if (!colors.length) return null;
  const picked = colors.find((c) => c.id === value);
  return (
    <div className={`flex min-w-0 items-center gap-1.5 ${className}`} role="radiogroup" aria-label="Colour">
      {colors.slice(0, max).map((c) => {
        const on = c.id === value;
        const out = c.stockQuantity <= 0;
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${c.name}${out ? " (out of stock)" : ""}`}
            title={c.name}
            data-cursor={c.name}
            onClick={(e) => {
              // Often inside a card link: pick the colour, don't navigate.
              e.preventDefault();
              e.stopPropagation();
              onChange(c.id);
            }}
            // A 20px tap area around a smaller dot.
            className="group/dot relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
          >
            <span
              className={`block rounded-full border border-ink/20 transition-shadow ${dotClassName} ${
                on
                  ? "ring-[1.5px] ring-ink ring-offset-[1.5px] ring-offset-surface"
                  : "group-hover/dot:ring-1 group-hover/dot:ring-ink/40 group-hover/dot:ring-offset-1 group-hover/dot:ring-offset-surface"
              } ${out ? "opacity-40" : ""}`}
              style={{ background: c.hexCode || "#c8c8c8" }}
            />
            {out && <span aria-hidden="true" className="pointer-events-none absolute h-px w-3.5 rotate-45 bg-ink/60" />}
          </button>
        );
      })}
      {colors.length > max &&
        (moreHref ? (
          <Link href={moreHref} className={`font-inter text-ink-3 hover:text-ink ${nameClassName}`}>
            +{colors.length - max}
          </Link>
        ) : (
          <span className={`font-inter text-ink-3 ${nameClassName}`}>+{colors.length - max}</span>
        ))}
      {picked && <span className={`min-w-0 truncate font-inter text-ink-3 ${nameClassName}`}>{picked.name}</span>}
    </div>
  );
}
