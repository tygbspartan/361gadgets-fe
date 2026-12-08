"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import { Icon } from "@iconify/react";
import { Offer, Product } from "@/types/product.types";
import ProductOffers, { AuthorisedBadge, SponsoredTag, VendorLink, isSponsored, offerStockFor, vendorName } from "./ProductOffers";
import { useCart } from "@/lib/redux/features/cart/useCart";
import { useWishlist } from "@/lib/redux/features/wishlist/useWishlist";
import { useCompare } from "@/lib/redux/features/compare/useCompare";
import { StarDisplay, ReviewSummary } from "./shared";
import { useFly } from "@/components/providers/FlyProvider";
import { useToast } from "@/components/ui/ToastStack";

interface Props {
  product: Product;
  summary?: ReviewSummary;
}

export default function ProductDetails({
  product,
  summary,
}: Props) {
  const { addItem: addToCart } = useCart();
  const { isInWishlist: isInWishlistFn, addItem: addToWishlist } = useWishlist();
  const { isCompared, toggle: toggleCompare, items: compareItems } = useCompare();
  const { flyToCart, flyToWishlist } = useFly();
  const { showToast } = useToast();
  const mainImgRef = useRef<HTMLDivElement>(null);

  // Wishlist membership is client-only state; gate it on mount so the SSR'd
  // heart (outline) matches the client's first render, then reflect reality.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isInWishlist = mounted && isInWishlistFn(product.id);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);

  // Color variants (optional). Default to the first in-stock color.
  const colors = product.colors ?? [];
  const hasColors = colors.length > 0;
  const [selectedColorId, setSelectedColorId] = useState<number | null>(
    hasColors
      ? (colors.find((c) => c.stockQuantity > 0) ?? colors[0]).id
      : null
  );
  const selectedColor = hasColors
    ? colors.find((c) => c.id === selectedColorId) ?? null
    : null;

  const images =
    product.images && product.images.length > 0
      ? [...product.images].sort((a, b) => {
          if (a.isPrimary && !b.isPrimary) return -1;
          if (!a.isPrimary && b.isPrimary) return 1;
          return a.displayOrder - b.displayOrder;
        })
      : [];

  const mainImage = images[selectedImageIndex];

  // Desktop thumbnail column: show an up/down arrow when it can scroll that
  // way. Only on desktop, where the column is vertical (on mobile it scrolls
  // sideways by swipe). The ResizeObserver also runs once on start.
  const thumbsRef = useRef<HTMLDivElement>(null);
  const [thumbScroll, setThumbScroll] = useState({ up: false, down: false });
  useEffect(() => {
    const el = thumbsRef.current;
    if (!el) return;
    const update = () => {
      const vertical = getComputedStyle(el).flexDirection === "column";
      const up = vertical && el.scrollTop > 1;
      const down = vertical && el.scrollTop + el.clientHeight < el.scrollHeight - 1;
      setThumbScroll((prev) => (prev.up === up && prev.down === down ? prev : { up, down }));
    };
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [images.length]);
  const scrollThumbs = (dir: 1 | -1) => {
    const el = thumbsRef.current;
    if (el) el.scrollBy({ top: dir * el.clientHeight * 0.75 });
  };

  // Vendor offers, already ranked by the server. The buy box uses the top one
  // that has stock for the chosen colour, unless the shopper picks another.
  const offers = product.offers ?? [];
  const [chosenOfferId, setChosenOfferId] = useState<number | null>(null);
  const colorKey = selectedColor?.id ?? null;
  const chosen = offers.find((o) => o.id === chosenOfferId);
  const buyOffer: Offer | null =
    (chosen && offerStockFor(chosen, colorKey) > 0 ? chosen : null) ??
    offers.find((o) => offerStockFor(o, colorKey) > 0) ??
    offers[0] ??
    null;

  const price = buyOffer ? Number(buyOffer.price) : product.price;
  const originalPrice = buyOffer
    ? buyOffer.originalPrice != null ? Number(buyOffer.originalPrice) : null
    : product.originalPrice;
  const hasDiscount = originalPrice != null && originalPrice > price;
  const saveAmount = hasDiscount ? originalPrice! - price : 0;

  // Stock is the buy-box offer's (for the selected colour).
  const effectiveStock = buyOffer ? offerStockFor(buyOffer, colorKey) : 0;
  const isOOS = effectiveStock === 0;
  const isLowStock = !isOOS && effectiveStock <= product.lowStockThreshold;
  const stockLabel = isOOS
    ? "Out of Stock"
    : isLowStock
    ? `Low Stock — Only ${effectiveStock} left`
    : "In Stock";

  const handleAddToCart = async () => {
    if (hasColors && !selectedColor) {
      showToast({ icon: "hugeicons:alert-02", title: "Please select a color", variant: "negative" });
      return;
    }
    if (!buyOffer) return;
    const rect = mainImgRef.current?.getBoundingClientRect();
    if (rect && mainImage) flyToCart(rect, mainImage.imageUrl);
    try {
      await addToCart(product, quantity, selectedColor?.id, buyOffer);
      setQuantity(1);
      showToast({ icon: "hugeicons:shopping-cart-check-in-02", title: "Added to Cart!", variant: "positive" });
    } catch {}
  };

  // "Add to cart" on a row of the offers list: that seller, quantity 1.
  const handleAddOffer = async (offer: Offer) => {
    if (hasColors && !selectedColor) {
      showToast({ icon: "hugeicons:alert-02", title: "Please select a color", variant: "negative" });
      return;
    }
    const rect = mainImgRef.current?.getBoundingClientRect();
    if (rect && mainImage) flyToCart(rect, mainImage.imageUrl);
    try {
      await addToCart(product, 1, selectedColor?.id, offer);
      showToast({ icon: "hugeicons:shopping-cart-check-in-02", title: `Added from ${vendorName(offer)}`, variant: "positive" });
    } catch {
      showToast({ icon: "mdi:alert-circle", title: "Couldn't add to cart", variant: "negative" });
    }
  };

  const handleWishlist = async () => {
    if (!isInWishlist) {
      const rect = mainImgRef.current?.getBoundingClientRect();
      if (rect && mainImage) flyToWishlist(rect, mainImage.imageUrl);
      try {
        await addToWishlist(product);
        showToast({ icon: "hugeicons:heart-add", title: "Added to Wishlist!", variant: "positive" });
      } catch {}
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: product.name, url: window.location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row gap-10 items-start">

      {/* LEFT — Image gallery (50%). On desktop a grid: a fixed thumbnail
          column, then the main image. The row's height comes from the square
          main image only, so any number of photos never makes it grow. */}
      <div className="w-full lg:w-1/2 flex flex-col lg:grid lg:grid-cols-[5.5rem_minmax(0,1fr)] lg:gap-3">

        {/* Main image — top on mobile, right on desktop */}
        <div ref={mainImgRef} className="order-1 lg:order-2 w-full relative aspect-square overflow-hidden rounded-[10px] bg-photo shadow-(--elev-2)">
          {mainImage ? (
            <Image
              src={mainImage.imageUrl}
              alt={mainImage.altText ?? product.name}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-contain"
              priority
            />
          ) : (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center">
              <span className="font-inter text-sm text-gray-400">No image</span>
            </div>
          )}
        </div>

        {/* Thumbnails — below on mobile (3 visible, x-scroll); on desktop a
            column as tall as the main image that scrolls up/down. */}
        {images.length > 0 && (
          <div className="order-2 lg:order-1 relative mt-3.75 lg:mt-0">
            <div
              ref={thumbsRef}
              className="flex flex-row lg:flex-col gap-2.5 lg:gap-3 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto lg:absolute lg:inset-0 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  onClick={() => setSelectedImageIndex(idx)}
                  aria-label={`Show image ${idx + 1} of ${images.length}`}
                  aria-current={selectedImageIndex === idx || undefined}
                  data-cursor={selectedImageIndex === idx ? "Showing" : "Show"}
                  className={`relative thumb-strip-item aspect-square shrink-0 overflow-hidden bg-photo border-[0.5px] border-line-2 transition-all ${
                    selectedImageIndex === idx
                      ? "shadow-[0px_2px_4px_0px_#00000026]"
                      : "opacity-60 hover:opacity-90"
                  }`}
                >
                  <Image
                    src={img.imageUrl}
                    // The button is labelled, so the thumbnail is decorative:
                    // repeating the alt for every thumb only adds noise.
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 88px, 33vw"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
            {/* Desktop: arrows appear only when there are more photos than fit. */}
            {thumbScroll.up && (
              <button
                type="button"
                onClick={() => scrollThumbs(-1)}
                aria-label="Previous photos"
                className="absolute left-1/2 top-1 z-10 hidden h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-line-2 bg-surface text-ink shadow-(--elev-2) hover:bg-surface-2 lg:flex"
              >
                <Icon icon="hugeicons:arrow-up-01" className="h-4 w-4" />
              </button>
            )}
            {thumbScroll.down && (
              <button
                type="button"
                onClick={() => scrollThumbs(1)}
                aria-label="More photos"
                className="absolute bottom-1 left-1/2 z-10 hidden h-7 w-7 -translate-x-1/2 items-center justify-center rounded-full border border-line-2 bg-surface text-ink shadow-(--elev-2) hover:bg-surface-2 lg:flex"
              >
                <Icon icon="hugeicons:arrow-down-01" className="h-4 w-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* RIGHT — Product details (50%) */}
      <div className="w-full lg:w-1/2 flex flex-col gap-0 lg:gap-4">

        {/* Stock status */}
        <p className="font-inter font-normal text-[14px] lg:text-base leading-none uppercase tracking-normal text-ink-2">
          {stockLabel}
        </p>

        {/* Name + Price (6px gap) */}
        <div className="flex flex-col gap-1.5 mt-2.5 lg:mt-0">
          <h1 className="font-montserrat font-normal text-[18px] lg:text-2xl leading-tight text-ink">
            {product.name}
          </h1>
          <div className="flex items-center gap-2.5 flex-wrap">
            {hasDiscount && (
              <span className="font-montserrat font-medium text-[14px] lg:text-[22px] leading-none text-ink-3 line-through">
                <span className="sr-only">Was </span>Rs. {originalPrice!.toLocaleString()}
              </span>
            )}
            <span className="font-montserrat font-medium text-[20px] lg:text-[22px] leading-none text-ink">
              {hasDiscount && <span className="sr-only">Now </span>}Rs. {price.toLocaleString()}
            </span>
            {hasDiscount && (
              <span className="rounded-md bg-green-700 text-white font-inter font-semibold text-[14px] leading-5.5 text-center px-2">
                Save Rs. {saveAmount.toLocaleString()}
              </span>
            )}
          </div>
          {/* Who the buy box sells from. */}
          {buyOffer ? (
            <p className="flex flex-wrap items-center gap-1.5 font-inter text-[13px] text-ink-2 lg:text-sm">
              Sold by <VendorLink offer={buyOffer} className="font-semibold text-ink" />
              {buyOffer.vendor.isAuthorized && <AuthorisedBadge />}
              {isSponsored(buyOffer) && <SponsoredTag />}
              {offers.length > 1 && (
                <a href="#offers-heading" className="ml-1 underline underline-offset-2 hover:text-ink">
                  {offers.length - 1} more {offers.length - 1 === 1 ? "offer" : "offers"}
                </a>
              )}
            </p>
          ) : (
            <p className="font-inter text-[13px] text-ink-2 lg:text-sm">No offers right now.</p>
          )}
        </div>

        {/* Rating + share + wishlist */}
        <div className="flex items-center gap-3 mt-4 lg:mt-0">
          <StarDisplay rating={summary?.averageRating ?? 0} size={24} />
          <span className="font-inter font-medium text-[20px] leading-none text-ink-2">
            ({summary?.totalReviews ?? 0})
          </span>
          <div className="ml-auto flex items-center gap-4">
            {/* Both icon buttons are the same 24px flex box: as inline content
                the heart picked up line-height below it and sat 3–4px higher
                than the share icon. */}
            <button
              onClick={handleShare}
              className="flex h-6 w-6 items-center justify-center hover:opacity-60 transition-opacity"
              aria-label="Share"
            >
              <Icon icon="tdesign:share-filled" width={24} height={24} />
            </button>
            <button
              onClick={handleWishlist}
              className="group flex h-6 w-6 items-center justify-center"
              aria-label="Wishlist"
              data-cursor={isInWishlist ? "In wishlist" : "Add to wishlist"}
            >
              <span className="relative block w-6 h-6">
                <Icon
                  icon="fa:heart-o"
                  width={24}
                  height={24}
                  className={`text-primary transition-opacity ${isInWishlist ? "opacity-0" : "group-hover:opacity-0"}`}
                />
                <Icon
                  icon="fa:heart"
                  width={24}
                  height={24}
                  className={`text-primary absolute inset-0 transition-opacity ${isInWishlist ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Color selector (only when the product has color variants) */}
        {hasColors && (
          <div className="flex flex-col gap-2.5 mt-4 lg:mt-0">
            <span className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink-2">
              Color:{" "}
              <span className="font-medium text-ink">
                {selectedColor?.name ?? "Select"}
              </span>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {colors.map((color) => {
                const oos = color.stockQuantity === 0;
                const active = color.id === selectedColorId;
                return (
                  <button
                    key={color.id}
                    type="button"
                    title={oos ? `${color.name} — out of stock` : color.name}
                    aria-label={oos ? `${color.name}, out of stock` : color.name}
                    aria-pressed={active}
                    data-cursor={oos ? `${color.name} · sold out` : color.name}
                    onClick={() => {
                      setSelectedColorId(color.id);
                      setQuantity(1);
                    }}
                    disabled={oos}
                    className={`relative h-9 w-9 rounded-full border-2 transition-all ${
                      active ? "border-ink" : "border-line-2"
                    } ${oos ? "opacity-40 cursor-not-allowed" : "hover:border-primary"}`}
                    style={{ backgroundColor: color.hexCode || "#e5e7eb" }}
                  >
                    {oos && (
                      // Drawn by CSS so the mark isn't page text; the button's
                      // label says "out of stock".
                      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-ink/60 after:content-['✕']" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Select Quantity + stepper + add to cart */}
        <div className="flex flex-col gap-2.5 mt-4 lg:mt-0">
          <span className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink-2">
            Select Quantity
          </span>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={isOOS || quantity <= 1}
                data-cursor-disabled={isOOS ? "Out of stock" : "Minimum is 1"}
                className="w-10 h-10 border border-line-2 rounded-[3px] flex items-center justify-center font-inter font-normal text-base uppercase disabled:opacity-40 disabled:cursor-not-allowed"
              >
                −
              </button>
              <div className="w-10 h-10 border border-line-2 rounded-[3px] flex items-center justify-center font-inter font-normal text-base uppercase">
                {quantity}
              </div>
              <button
                onClick={() => setQuantity((q) => Math.min(effectiveStock, q + 1))}
                disabled={isOOS || quantity >= effectiveStock}
                data-cursor-disabled={isOOS ? "Out of stock" : `Only ${effectiveStock} in stock`}
                className="w-10 h-10 border border-line-2 rounded-[3px] flex items-center justify-center font-inter font-normal text-base uppercase disabled:opacity-40 disabled:cursor-not-allowed"
              >
                +
              </button>
            </div>
            <button
              onClick={handleAddToCart}
              disabled={isOOS}
              data-cursor-disabled="Out of stock"
              className="btn-accent btn-cart shrink-0 whitespace-nowrap h-10 min-w-40 font-inter font-semibold text-[14px] lg:text-base leading-none uppercase tracking-wide rounded-[8px] px-6 disabled:opacity-40 disabled:cursor-not-allowed disabled:grayscale"
            >
              {isOOS ? "OUT OF STOCK" : "ADD TO CART"}
            </button>
          </div>

          {/* Compare: add/remove, and a shortcut to the comparison once 2+ are picked. */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={() => void toggleCompare(product)}
              aria-pressed={mounted && isCompared(product.id)}
              className="inline-flex items-center gap-1.5 font-inter text-[13px] lg:text-sm font-medium text-ink underline-offset-4 hover:underline"
            >
              <Icon
                icon={mounted && isCompared(product.id) ? "mdi:check-circle" : "mdi:compare-horizontal"}
                width={18}
                height={18}
                className={mounted && isCompared(product.id) ? "text-(--brand-accent)" : ""}
              />
              {mounted && isCompared(product.id) ? "Added to compare (remove)" : "Add to compare"}
            </button>
            {mounted && isCompared(product.id) && compareItems.length >= 2 && (
              <Link
                href={`/compare?ids=${compareItems.map((i) => i.id).join(",")}`}
                className="font-inter text-[13px] lg:text-sm font-semibold text-(--brand-accent) underline underline-offset-4"
              >
                Compare {compareItems.length} products
              </Link>
            )}
          </div>
        </div>

        {/* Every seller's offer */}
        <div className="mt-4 lg:mt-0">
          <ProductOffers
            product={product}
            offers={offers}
            colorId={colorKey}
            onAdd={handleAddOffer}
            selectedOfferId={buyOffer?.id ?? null}
            onSelect={(o) => {
              setChosenOfferId(o.id);
              setQuantity(1);
            }}
          />
        </div>

        {/* Product Overview */}
        <div className="flex flex-col gap-2.5 mt-4 lg:mt-0">
          <p className="font-inter font-normal text-[14px] lg:text-base leading-none uppercase text-primary">
            Product Overview
          </p>
          {product.brand && (
            <div className="flex flex-col gap-1.25">
              <p className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink">Brand</p>
              <p className="font-inter font-normal text-[14px] lg:text-base leading-5 tracking-[0.02em] text-justify text-ink-2">
                {product.brand.slug ? (
                  <Link
                    href={`${ROUTES.BRAND}/${product.brand.slug}`}
                    className="underline-offset-4 hover:text-ink hover:underline"
                  >
                    {product.brand.name}
                  </Link>
                ) : (
                  product.brand.name
                )}
              </p>
            </div>
          )}
          {product.category && (
            <div className="flex flex-col gap-1.25">
              <p className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink">Product Type</p>
              <p className="font-inter font-normal text-[14px] lg:text-base leading-5 tracking-[0.02em] text-justify text-ink-2">
                {product.category.slug ? (
                  <Link
                    href={`${ROUTES.CATEGORY}/${product.category.slug}`}
                    className="underline-offset-4 hover:text-ink hover:underline"
                  >
                    {product.category.name}
                  </Link>
                ) : (
                  product.category.name
                )}
              </p>
            </div>
          )}
          {product.countryOfOrigin && (
            <div className="flex flex-col gap-1.25">
              <p className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink">Country of Origin</p>
              <p className="font-inter font-normal text-[14px] lg:text-base leading-5 tracking-[0.02em] text-justify text-ink-2">
                {product.countryOfOrigin}
              </p>
            </div>
          )}
          {product.longDescription && (
            <div className="flex flex-col gap-1.25">
              <p className="font-inter font-normal text-[14px] lg:text-base leading-none capitalize text-ink">Description</p>
              <p className="font-inter font-normal text-[14px] lg:text-base leading-5 tracking-[0.02em] text-justify text-ink-2 whitespace-pre-line">
                {product.longDescription}
              </p>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
