"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { useRef, useState } from "react";
import { Product } from "@/types/product.types";
import { useAddToCart } from "@/lib/redux/features/cart/useCart";
import { useWishlist } from "@/lib/redux/features/wishlist/useWishlist";
import { useCompare } from "@/lib/redux/features/compare/useCompare";
import { ROUTES } from "@/constants/routes";
import { useFly } from "@/components/providers/FlyProvider";
import { useToast } from "@/components/ui/ToastStack";
import { rs } from "@/lib/utils";
import AddToCartButton from "@/components/ui/AddToCartButton";
import ColorDots, { defaultColorId } from "@/components/products/ColorDots";
import { useHydrated } from "@/hooks/useHydrated";

// How wide a card is drawn, so the browser downloads a photo that size rather
// than a full-screen one: 2 columns on phones, 3 on tablets, 5–6 on desktop.
const CARD_SIZES = "(min-width: 1350px) 17vw, (min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw";
// Colour dots shown on a card before "+N".
const MAX_DOTS = 5;

interface Props {
  /** For one seller's product (vendor page), pass it with that seller's
   *  price/stock and `cheapestOfferId` set to their offer, so the button buys
   *  from them. */
  product: Product;
}

export default function ProductGridCard({ product }: Props) {
  const { flyToCart, flyToWishlist } = useFly();
  const { showToast } = useToast();
  const imgRef = useRef<HTMLDivElement>(null);
  const { isInWishlist, addItem: addToWishlist } = useWishlist();
  const addToCart = useAddToCart();
  const { isCompared, toggle: toggleCompare } = useCompare();
  // Wishlist and compare live in the browser (localStorage / the signed-in
  // session): show the server's "not yet" state until hydration, or the HTML
  // wouldn't match.
  const hydrated = useHydrated();
  const compared = hydrated && isCompared(product.id);

  // Inside the card's link: keep the click from navigating to the product.
  const handleCompare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void toggleCompare(product);
  };

  const sortedImages =
    product.images && product.images.length > 0
      ? [...product.images].sort((a, b) => {
          if (a.isPrimary && !b.isPrimary) return -1;
          if (!a.isPrimary && b.isPrimary) return 1;
          return a.displayOrder - b.displayOrder;
        })
      : [];
  // Products sold in colours need one picked before adding (the cart refuses
  // a line without it). The first colour in stock is picked to start with.
  const colors = product.colors ?? [];
  const [colorId, setColorId] = useState<number | null>(() => defaultColorId(colors));
  const color = colors.find((c) => c.id === colorId);

  // The picked colour's own photo, when it has one, leads the card.
  const primaryImg = color?.imageUrl ?? sortedImages[0]?.imageUrl;
  const hoverImg = color?.imageUrl ? sortedImages[0]?.imageUrl ?? primaryImg : sortedImages[1]?.imageUrl ?? primaryImg;

  const inWishlist = hydrated && isInWishlist(product.id);
  // Prices can arrive as strings (decimal columns): compare them as numbers.
  const price = Number(product.price);
  const original = product.originalPrice != null ? Number(product.originalPrice) : null;
  const hasDiscount = original != null && original > price;
  const saveAmount = hasDiscount ? original - price : 0;
  const isOOS = product.stockQuantity === 0;

  const handleWishlist = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!inWishlist) {
      const rect = imgRef.current?.getBoundingClientRect();
      if (rect && primaryImg) flyToWishlist(rect, primaryImg);
      try {
        await addToWishlist(product);
        showToast({
          icon: "hugeicons:heart-add",
          title: "Added to Wishlist!",
          variant: "positive",
        });
      } catch {}
    }
  };

  // Returns false when it failed, so the button doesn't say "Added".
  const handleAddToCart = async () => {
    if (isOOS) return false;
    if (colors.length > 0 && !colorId) {
      showToast({ icon: "mdi:palette-outline", title: "Pick a colour first", variant: "negative" });
      return false;
    }
    const rect = imgRef.current?.getBoundingClientRect();
    try {
      await addToCart(product, 1, colorId ?? undefined);
      // Only once it worked, so a failed add doesn't fly a photo to the cart.
      if (rect && primaryImg) flyToCart(rect, primaryImg);
      showToast({
        icon: "hugeicons:shopping-cart-check-in-02",
        title: "Added to Cart!",
        description: color ? `Colour: ${color.name}` : undefined,
        variant: "positive",
      });
    } catch (err) {
      // Say why instead of failing silently (e.g. that colour just sold out).
      const message = (err as { data?: { message?: string } })?.data?.message;
      showToast({
        icon: "mdi:alert-circle-outline",
        title: "Couldn't add to cart",
        description: message,
        variant: "negative",
      });
      return false;
    }
  };

  return (
    // Sized by the card's own width (a container query), not the screen's: the
    // same screen can hold wide homepage cards and narrow ones beside the
    // products page's filter sidebar. Large type from ~216px wide.
    <div className="@container">
      <div className="product-card cart-hover-scope surface-card hover-lift h-full rounded-2xl p-3 @[13.5rem]:p-5 flex flex-col group">
        <Link
          href={`${ROUTES.PRODUCT}/${product.slug}`}
          data-cursor="View"
          className="block relative"
        >
          <div
            ref={imgRef}
            className="relative w-full aspect-square overflow-hidden rounded-xl bg-linear-to-br from-photo to-photo-2 ring-1 ring-ink/5"
          >
            {primaryImg ? (
              <>
                <Image
                  src={primaryImg}
                  alt={product.name}
                  fill
                  sizes={CARD_SIZES}
                  className="object-contain transition-all duration-300 group-hover:opacity-0 group-hover:scale-105"
                />
                <Image
                  src={hoverImg ?? primaryImg}
                  alt={product.name}
                  fill
                  sizes={CARD_SIZES}
                  className="object-contain scale-105 opacity-0 transition-all duration-300 group-hover:opacity-100"
                />
              </>
            ) : (
              <div className="w-full h-full bg-gray-100" />
            )}
            <div className="absolute inset-0 bg-black/15 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl" />
            {/* More than one shop sells it: a tag on the photo (the card's price
                and button are the cheapest one's; the product page lists all). */}
            {(product.offerCount ?? 0) > 1 && (
              <span className="absolute bottom-2 left-2 inline-flex h-5.5 @[13.5rem]:h-7 items-center gap-1 rounded-full border border-ink/10 bg-surface/85 px-1.5 @[13.5rem]:px-2.5 font-inter text-[9px] @[13.5rem]:text-[11px] font-semibold text-foreground shadow-(--elev-1) backdrop-blur">
                <Icon icon="mdi:storefront-outline" aria-hidden="true" className="h-3 w-3 @[13.5rem]:h-3.5 @[13.5rem]:w-3.5" />
                {product.offerCount} sellers
              </span>
            )}
            {/* White pill rather than the dark theme's white-alpha glass, which
                vanished against a light product backdrop. */}
            {/* Compare: shown on hover (always on touch screens, and while selected). */}
            <button
              type="button"
              onClick={handleCompare}
              aria-pressed={compared}
              aria-label={compared ? "Remove from comparison" : "Add to comparison"}
              data-cursor={compared ? "Remove from compare" : "Compare"}
              className={`absolute top-2 left-2 h-5.5 @[13.5rem]:h-8.5 rounded-full border shadow-(--elev-1) flex items-center gap-1 px-1.5 @[13.5rem]:px-2.5 font-inter text-[9px] @[13.5rem]:text-[11px] font-semibold uppercase tracking-[0.06em] transition-[opacity,background-color,color] duration-300 ${
                compared
                  ? "opacity-100 bg-ink text-on-ink border-ink"
                  : "opacity-0 group-hover:opacity-100 [@media(hover:none)]:opacity-100 bg-surface/85 backdrop-blur text-foreground border-ink/10 hover:bg-surface"
              }`}
            >
              <Icon icon={compared ? "mdi:check" : "mdi:compare-horizontal"} className="w-3 h-3 @[13.5rem]:w-4 @[13.5rem]:h-4" />
              <span className="hidden @[13.5rem]:inline">{compared ? "Comparing" : "Compare"}</span>
            </button>
            <button
              onClick={handleWishlist}
              className="group/heart absolute top-2 right-2 w-5.5 h-5.5 @[13.5rem]:w-8.5 @[13.5rem]:h-8.5 rounded-full bg-surface/85 backdrop-blur border border-ink/10 shadow-(--elev-1) flex items-center justify-center p-1 @[13.5rem]:p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-surface"
              aria-label="Add to wishlist"
              data-cursor={inWishlist ? "In wishlist" : "Add to wishlist"}
            >
              <span className="relative inline-block w-3.25 h-3.25 @[13.5rem]:w-4.5 @[13.5rem]:h-4.5">
                <Icon
                  icon="fa:heart-o"
                  className={`w-full h-full text-foreground transition-opacity ${inWishlist ? "opacity-0" : "group-hover/heart:opacity-0"}`}
                />
                <Icon
                  icon="fa:heart"
                  className={`w-full h-full text-primary absolute inset-0 transition-opacity ${inWishlist ? "opacity-100" : "opacity-0 group-hover/heart:opacity-100"}`}
                />
              </span>
            </button>
          </div>
        </Link>

        <Link href={`${ROUTES.PRODUCT}/${product.slug}`} className="mt-2.25">
          {/* No separate brand label: product names already start with the brand. */}
          <p
            title={product.name}
            className="font-montserrat font-normal @[13.5rem]:font-medium text-[12px] @[13.5rem]:text-[16px] leading-[1.2] text-foreground line-clamp-2 hover:text-primary transition-colors"
          >
            {product.name}
          </p>
        </Link>

        {/* Order below the image: name, Save badge, price, Add to cart. */}
        <div className="mt-auto pt-2.25 @[13.5rem]:pt-2.5">
          {/* Savings keeps its green: discount is one of the states where hue
              still carries meaning in this otherwise monochrome palette. */}
          {hasDiscount && (
            <span className="mb-1.5 inline-block rounded-md bg-green-700 px-1.5 py-px font-inter font-semibold text-[8px] @[13.5rem]:text-[12px] lg:text-[11px]! text-white">
              Save {rs(saveAmount)}
            </span>
          )}
          {/* Prices: the original sits to the right when there's room, otherwise
              it wraps below. */}
          <div className="flex max-w-full flex-wrap items-baseline gap-x-1 gap-y-1">
            {/* The cheapest in-stock offer, which is what this card's button buys. */}
            <span className="whitespace-nowrap font-montserrat font-bold text-[13px] @[13.5rem]:text-[19px] lg:text-[17px]! leading-none text-foreground">
              {rs(product.price)}
            </span>
            {hasDiscount && (
              <span className="whitespace-nowrap font-montserrat font-semibold text-[10px] @[13.5rem]:text-[13px] line-through text-ink-3">
                <span className="sr-only">Was </span>{rs(product.originalPrice)}
              </span>
            )}
          </div>
          <ColorDots
            colors={colors}
            value={colorId}
            onChange={setColorId}
            max={MAX_DOTS}
            moreHref={`${ROUTES.PRODUCT}/${product.slug}`}
            dotClassName="h-3 w-3 @[13.5rem]:h-3.5 @[13.5rem]:w-3.5"
            nameClassName="text-[10px] @[13.5rem]:text-[12px]"
            className="mt-2"
          />

          <AddToCartButton
            onAdd={handleAddToCart}
            disabled={isOOS}
            data-cursor-disabled="Out of stock"
            className="cart-btn-outline mt-2.25 w-full font-inter font-medium text-[11px] @[13.5rem]:text-[14px] leading-none rounded-[8px] h-7 @[13.5rem]:h-9 px-2 @[13.5rem]:px-2.5 py-0"
          />
        </div>
      </div>
    </div>
  );
}
