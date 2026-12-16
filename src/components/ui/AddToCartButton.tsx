"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";

/*
 * The site's "Add to cart" button (product cards, seller cards, compare).
 *
 *   hover  -> a little cart rolls in from the left, each letter of the label
 *             hops over it as it passes, and it parks just right of the
 *             label for as long as the hover lasts. Hovering
 *             anywhere inside a `.cart-hover-scope` (a product card) does the
 *             same. Pure CSS (globals.css, "cart-run"); this component only
 *             measures where each letter sits, so its hop is timed to the
 *             moment the cart reaches it.
 *   click  -> the button gives a little jump, shows "Adding…" with a spinner,
 *             then "Added" with a tick for 3 seconds, then goes back to normal.
 *
 * `onAdd` does the work; return false (or throw) when it failed, and the
 * button goes straight back to normal instead of saying "Added".
 * Pass the size / colour classes as className; the behaviour is the same
 * everywhere.
 */

type State = "idle" | "adding" | "added";

/** How long "Added" stays before the button goes back to "Add to cart". */
const ADDED_MS = 3000;
/** Must match --run-ms in globals.css (.cart-btn). */
const RUN_MS = 700;
/** A letter's hop peaks this long after it starts (45% of the 300ms hop). */
const HOP_PEAK_MS = 135;

interface Props {
  onAdd: () => Promise<boolean | void> | boolean | void;
  disabled?: boolean;
  /** Shown when disabled, e.g. "Out of stock". */
  disabledLabel?: string;
  label?: string;
  className?: string;
  "aria-label"?: string;
  "data-cursor-disabled"?: string;
}

export default function AddToCartButton({
  onAdd,
  disabled = false,
  disabledLabel = "Out of stock",
  label = "Add to cart",
  className = "",
  ...rest
}: Props) {
  const [state, setState] = useState<State>("idle");
  const [jumping, setJumping] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const runnerRef = useRef<HTMLSpanElement>(null);
  const lettersRef = useRef<(HTMLSpanElement | null)[]>([]);

  const animated = !disabled && state === "idle";

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // Where the cart starts and stops, and when each letter should hop: the
  // moment the cart's centre reaches the letter's centre. Re-measured when
  // the button changes size.
  useLayoutEffect(() => {
    const btn = btnRef.current;
    const runner = runnerRef.current;
    if (!animated || !btn || !runner) return;
    const measure = () => {
      const width = btn.clientWidth;
      const iconW = runner.offsetWidth;
      const from = 4;
      // Parks just right of the label (a small gap after the last letter),
      // but never past the button's edge.
      const letters = lettersRef.current.filter(Boolean) as HTMLSpanElement[];
      const last = letters[letters.length - 1];
      const textEnd = last ? last.offsetLeft + last.offsetWidth : width / 2;
      // A clear space (about a letter's width plus a bit) so the cart doesn't
      // look stuck to the last letter.
      const gap = Math.round(iconW * 0.5) + 10;
      const to = Math.max(from, Math.min(textEnd + gap, width - iconW - 2));
      btn.style.setProperty("--run-from", `${from}px`);
      btn.style.setProperty("--run-to", `${to}px`);
      lettersRef.current.forEach((el) => {
        if (!el) return;
        const centre = el.offsetLeft + el.offsetWidth / 2;
        const t = ((centre - iconW / 2 - from) / (to - from || 1)) * RUN_MS;
        el.style.setProperty("--hop", `${Math.max(0, Math.round(t - HOP_PEAK_MS))}ms`);
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(btn);
    return () => ro.disconnect();
  }, [animated, label]);

  const handleClick = async (e: React.MouseEvent) => {
    // Cards wrap the button in a link: don't navigate.
    e.preventDefault();
    e.stopPropagation();
    if (disabled || state === "adding") return;

    // Restart the jump even if the last one hasn't finished.
    setJumping(false);
    requestAnimationFrame(() => setJumping(true));
    setState("adding");
    let ok = true;
    try {
      ok = (await onAdd()) !== false;
    } catch {
      ok = false;
    }
    if (!ok) {
      setState("idle");
      return;
    }
    setState("added");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), ADDED_MS);
  };

  const text = disabled ? disabledLabel : state === "adding" ? "Adding…" : state === "added" ? "Added" : label;

  return (
    <button
      ref={btnRef}
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-busy={state === "adding" || undefined}
      // Only the button's own jump, not the spinner or letters inside it.
      onAnimationEnd={(e) => e.target === e.currentTarget && setJumping(false)}
      className={`btn-accent btn-cart cart-btn relative inline-flex items-center justify-center whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale ${
        jumping ? "cart-jump" : ""
      } ${className}`}
      {...rest}
    >
      {animated ? (
        <>
          <span ref={runnerRef} aria-hidden="true" className="cart-runner pointer-events-none absolute top-1/2 -translate-y-1/2 opacity-0">
            <Icon icon="hugeicons:shopping-cart-02" className="block h-[1em] w-[1em]" />
          </span>
          <span aria-hidden="true" className="inline-flex">
            {Array.from(label).map((ch, i) => (
              <span
                key={i}
                ref={(el) => {
                  lettersRef.current[i] = el;
                }}
                className="cart-letter inline-block"
              >
                {ch === " " ? "\u00A0" : ch}
              </span>
            ))}
          </span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        <>
          {!disabled && (
            <Icon
              icon={state === "adding" ? "mdi:loading" : "mdi:check"}
              aria-hidden="true"
              className={`mr-1.5 h-[1.15em] w-[1.15em] shrink-0 ${state === "adding" ? "animate-spin" : ""}`}
            />
          )}
          <span aria-live="polite">{text}</span>
        </>
      )}
    </button>
  );
}
