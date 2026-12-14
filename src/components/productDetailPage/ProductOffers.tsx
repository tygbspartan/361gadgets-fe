"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { ROUTES } from "@/constants/routes";
import type { Offer } from "@/types/product.types";
import { rs } from "@/lib/utils";
import AddToCartButton from "@/components/ui/AddToCartButton";

/*
 * "Sold by" on the product page: every vendor selling this product, one card
 * each, in the server's ranking (sponsored first, then cheapest in stock, out
 * of stock last). The first 5 show; the rest sit behind "See all sellers".
 * Each card is its own buy box: price, quantity and Add to cart.
 */

export const VISIBLE_OFFERS = 5;

export const vendorName = (o: Offer) =>
  o.vendor.companyName || o.vendor.firstName || "Seller";

export const isSponsored = (o: Offer) => !!o.sponsoredUntil && new Date(o.sponsoredUntil) > new Date();

/** The seller's name, linked to their page when they have one. */
export function VendorLink({ offer, className = "" }: { offer: Offer; className?: string }) {
  const name = vendorName(offer);
  return offer.vendor.vendorSlug ? (
    <Link href={`${ROUTES.VENDORS}/${offer.vendor.vendorSlug}`} className={`hover:underline underline-offset-2 ${className}`}>
      {name}
    </Link>
  ) : (
    <span className={className}>{name}</span>
  );
}

/** An offer's stock for a colour (or its total when the product has no colours). */
export function offerStockFor(o: Offer, colorId: number | null) {
  if (colorId == null) return o.stockQuantity;
  return o.colorStocks.find((c) => c.colorId === colorId)?.stockQuantity ?? 0;
}

/** "Authorised" pill. `iconOnly` (the seller cards) shows just the tick; the
    text stays for screen readers and in the hover title. */
export function AuthorisedBadge({ className = "", iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  const title = "Authorised vendor, verified by 361 Gadgets";
  if (iconOnly) {
    return (
      <span className={`inline-flex items-center text-success ${className}`} title={title}>
        <Icon icon="mdi:check-decagram" width={18} height={18} aria-hidden="true" />
        <span className="sr-only">Authorised vendor</span>
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-inter text-[11px] font-semibold text-success ${className}`}
      title={title}
    >
      <Icon icon="mdi:check-decagram" width={13} height={13} />
      Authorised
    </span>
  );
}

export function SponsoredTag() {
  return (
    <span className="rounded border border-line-2 px-1.5 py-0.5 font-inter text-[10px] font-semibold uppercase tracking-wide text-ink-3">
      Sponsored
    </span>
  );
}

interface Props {
  offers: Offer[];
  colorId: number | null;
  /** Adds this offer (current colour) to the cart; false when it failed. */
  onAdd: (offer: Offer, quantity: number) => boolean | void | Promise<boolean | void>;
}

export default function ProductOffers({ offers, colorId, onAdd }: Props) {
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? offers : offers.slice(0, VISIBLE_OFFERS);
  const hidden = offers.length - VISIBLE_OFFERS;

  return (
    <section aria-labelledby="offers-heading" className="flex flex-col gap-3">
      <h2 id="offers-heading" className="font-inter text-[14px] font-normal uppercase leading-none text-primary lg:text-base">
        {offers.length <= 1 ? "Sold by" : `Sold by ${offers.length} sellers`}
      </h2>

      {offers.length === 0 ? (
        <p className="font-inter text-[13px] text-ink-2 lg:text-sm">No sellers have this right now.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((offer) => (
            // Keyed by colour too, so the quantity resets when it changes.
            <OfferCard key={`${offer.id}-${colorId ?? "x"}`} offer={offer} colorId={colorId} onAdd={onAdd} />
          ))}
        </ul>
      )}

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-fit font-inter text-[13px] font-semibold text-ink underline underline-offset-4 lg:text-sm"
          aria-expanded={showAll}
        >
          {showAll ? "Show fewer sellers" : `See all ${offers.length} sellers`}
        </button>
      )}
    </section>
  );
}

const STEP_BTN =
  "flex h-10 w-10 items-center justify-center rounded-[3px] border border-line-2 font-inter text-base disabled:cursor-not-allowed disabled:opacity-40";

/*
 * One seller's offer as a card. On top, the seller's details: stock, the
 * store's name and "View on map" on one line, then delivery / warranty notes.
 * Below them, the price on the left and quantity + Add to cart on the right
 * (stacked when the card is narrow, measured on the card itself).
 */
function OfferCard({ offer, colorId, onAdd }: { offer: Offer; colorId: number | null; onAdd: Props["onAdd"] }) {
  const [quantity, setQuantity] = useState(1);
  const stock = offerStockFor(offer, colorId);
  const oos = stock <= 0;
  const low = !oos && stock <= offer.lowStockThreshold;
  const price = Number(offer.price);
  const original = offer.originalPrice != null ? Number(offer.originalPrice) : null;
  const hasDiscount = original != null && original > price;

  const add = async () => {
    const ok = await onAdd(offer, quantity);
    if (ok !== false) setQuantity(1);
    return ok;
  };

  return (
    <li className="@container surface-card flex flex-col gap-3 rounded-xl border border-line p-4 lg:p-5">
      {/* Seller details: stock, name + map, notes. */}
      <div>
        <p
          className={`font-inter text-[12px] font-semibold uppercase tracking-wide lg:text-[13px] ${
            oos ? "text-(--brand-accent) dark:text-red-400" : low ? "text-ink-2" : "text-success"
          }`}
        >
          {oos ? "Out of stock" : low ? `Low stock: only ${stock} left` : "In stock"}
        </p>

        {/* One line across the card. A very long store name is cut short ("…")
            rather than pushing "View on map" onto the next line. */}
        <div className="mt-1.5 flex min-w-0 items-center gap-x-2.5">
          <VendorLink offer={offer} className="min-w-0 truncate font-montserrat text-[15px] font-semibold text-ink lg:text-base" />
          {offer.vendor.isAuthorized && <AuthorisedBadge iconOnly className="-ml-1 shrink-0" />}
          {isSponsored(offer) && (
            <span className="shrink-0">
              <SponsoredTag />
            </span>
          )}
          {offer.vendor.mapUrl && (
            <a
              href={offer.vendor.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap font-inter text-[12px] text-ink-2 underline underline-offset-2 hover:text-ink lg:text-[13px]"
            >
              <Icon icon="mdi:map-marker-outline" width={14} height={14} />
              View on map
            </a>
          )}
      </div>

      {(offer.deliveryNote || offer.warrantyNote) && (
        <ul className="mt-1.5 font-inter text-[12px] leading-5 text-ink-3 lg:text-[13px]">
          {offer.deliveryNote && <li>{offer.deliveryNote}</li>}
          {offer.warrantyNote && <li>{offer.warrantyNote}</li>}
        </ul>
      )}
      </div>

      {/* Price on the left, quantity + Add to cart on the right. */}
      <div className="flex flex-col gap-2.5 @[30rem]:flex-row @[30rem]:items-center @[30rem]:justify-between @[30rem]:gap-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {hasDiscount && (
            <span className="rounded-md bg-green-700 px-2 font-inter text-[12px] font-semibold leading-5 text-white">
              Save {rs(original! - price)}
            </span>
          )}
          <span className="font-montserrat text-[20px] font-semibold leading-none text-ink lg:text-[22px]">
            {hasDiscount && <span className="sr-only">Now </span>}
            {rs(price)}
          </span>
          {hasDiscount && (
            <span className="font-montserrat text-[14px] leading-none text-ink-3 line-through">
              <span className="sr-only">Was </span>
              {rs(original)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            disabled={oos || quantity <= 1}
            aria-label="Decrease quantity"
            className={STEP_BTN}
          >
            −
          </button>
          <span className="flex h-10 w-10 items-center justify-center rounded-[3px] border border-line-2 font-inter text-base" aria-live="polite">
            <span className="sr-only">Quantity </span>
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
            disabled={oos || quantity >= stock}
            aria-label="Increase quantity"
            data-cursor-disabled={oos ? "Out of stock" : `Only ${stock} in stock`}
            className={STEP_BTN}
          >
            +
          </button>
          <AddToCartButton
            onAdd={add}
            disabled={oos}
            aria-label={oos ? `Out of stock at ${vendorName(offer)}` : `Add to cart from ${vendorName(offer)}`}
            data-cursor-disabled="Out of stock"
            className="h-10 flex-1 rounded-[8px] px-5 font-inter text-[13px] font-semibold uppercase tracking-wide @[30rem]:min-w-44 @[30rem]:flex-none lg:text-[14px]"
          />
        </div>
      </div>
    </li>
  );
}
