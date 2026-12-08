"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { ROUTES } from "@/constants/routes";
import type { Offer, Product } from "@/types/product.types";

/*
 * "Offers from N sellers" on the product page: every vendor selling this
 * product, in the server's ranking (sponsored first, then cheapest in stock,
 * out of stock last). The first 5 show; the rest sit behind "See all offers".
 * Each row can add that seller's offer to the cart.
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

const rs = (v: number | string) => `Rs. ${Number(v).toLocaleString()}`;

export function AuthorisedBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 font-inter text-[11px] font-semibold text-success ${className}`}
      title="Authorised vendor, verified by 361 Gadgets"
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
  product: Product;
  offers: Offer[];
  colorId: number | null;
  /** Adds this offer (qty 1, current colour) to the cart. */
  onAdd: (offer: Offer) => void;
  /** The offer the buy box above is using, highlighted in the list. */
  selectedOfferId?: number | null;
  onSelect?: (offer: Offer) => void;
}

export default function ProductOffers({ product, offers, colorId, onAdd, selectedOfferId, onSelect }: Props) {
  const [showAll, setShowAll] = useState(false);
  if (offers.length === 0) return null;

  const visible = showAll ? offers : offers.slice(0, VISIBLE_OFFERS);
  const hidden = offers.length - VISIBLE_OFFERS;

  return (
    <section aria-labelledby="offers-heading" className="flex flex-col gap-3">
      <h2 id="offers-heading" className="font-inter text-[14px] font-normal uppercase leading-none text-primary lg:text-base">
        {offers.length === 1 ? "Sold by 1 seller" : `Offers from ${offers.length} sellers`}
      </h2>

      <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line">
        {visible.map((offer) => {
          const stock = offerStockFor(offer, colorId);
          const oos = stock <= 0;
          const low = !oos && stock <= offer.lowStockThreshold;
          const was = offer.originalPrice != null && Number(offer.originalPrice) > Number(offer.price) ? offer.originalPrice : null;
          const selected = offer.id === selectedOfferId;
          return (
            <li
              key={offer.id}
              className={`flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:gap-4 lg:p-4 ${selected ? "bg-surface-2" : ""}`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <VendorLink offer={offer} className="font-montserrat text-[14px] font-semibold text-ink lg:text-[15px]" />
                  {offer.vendor.isAuthorized && <AuthorisedBadge />}
                  {isSponsored(offer) && <SponsoredTag />}
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-inter text-[12px] text-ink-3 lg:text-[13px]">
                  <span className={oos ? "text-(--brand-accent) dark:text-red-400" : low ? "text-ink-2" : "text-success"}>
                    {oos ? "Out of stock" : low ? `Only ${stock} left` : "In stock"}
                  </span>
                  {offer.deliveryNote && <span>{offer.deliveryNote}</span>}
                  {offer.warrantyNote && <span>{offer.warrantyNote}</span>}
                  {offer.vendor.mapUrl && (
                    <a
                      href={offer.vendor.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-ink-2 underline underline-offset-2 hover:text-ink"
                    >
                      <Icon icon="mdi:map-marker-outline" width={14} height={14} />
                      View on map
                    </a>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <div className="text-right">
                  <div className="font-montserrat text-[15px] font-semibold text-ink lg:text-[16px]">{rs(offer.price)}</div>
                  {was && <div className="font-inter text-[12px] text-ink-3 line-through"><span className="sr-only">Was </span>{rs(was)}</div>}
                </div>
                <div className="flex items-center gap-2">
                  {onSelect && !selected && !oos && (
                    <button
                      type="button"
                      onClick={() => onSelect(offer)}
                      className="h-9 rounded-[8px] border border-line-2 px-3 font-inter text-[12px] font-semibold uppercase tracking-wide text-ink hover:border-ink"
                    >
                      Choose
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onAdd(offer)}
                    disabled={oos}
                    aria-label={`Add to cart from ${vendorName(offer)}`}
                    className="btn-accent btn-cart h-9 rounded-[8px] px-3 font-inter text-[12px] font-semibold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {oos ? "Sold out" : "Add to cart"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-fit font-inter text-[13px] font-semibold text-ink underline underline-offset-4 lg:text-sm"
          aria-expanded={showAll}
        >
          {showAll ? "Show fewer offers" : `See all ${offers.length} offers`}
        </button>
      )}
      <p className="font-inter text-[12px] text-ink-3">
        You pay 361 Gadgets and we deliver. Returns and warranty for {product.name} are handled by the seller you choose.
      </p>
    </section>
  );
}
