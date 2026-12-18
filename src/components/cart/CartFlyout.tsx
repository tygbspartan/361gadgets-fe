"use client";

import { useState, useEffect, Fragment } from "react";
import Image from "next/image";
import Link from "next/link";
import EmptyState from "@/components/ui/EmptyState";
import ListSkeleton from "@/components/skeletons/ListSkeleton";
import ResponsiveFlyout from "@/components/ui/ResponsiveFlyout";
import { Icon } from "@iconify/react";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "@/lib/redux/features/cart/useCart";
import { useToast } from "@/components/ui/ToastStack";
import { CartItem } from "@/types/cart.types";
import { ROUTES } from "@/constants/routes";
import { CHECKOUT_SELECTION_EVENT, CHECKOUT_SELECTION_KEY } from "@/constants/checkout";
import ColorTag from "@/components/ui/ColorTag";
import { rs } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function CartFlyout({ open, onClose }: Props) {
  const router = useRouter();
  const pathname = usePathname();

  const { items: cartItems, isLoading, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  // Opened on checkout: the ticked ids it started with (sorted, joined), and
  // whether a quantity changed or a line was removed since. Checkout stays
  // disabled until something differs, as nothing would change otherwise.
  // null = opened elsewhere, so no such gate.
  const [baseline, setBaseline] = useState<string | null>(null);
  const [edited, setEdited] = useState(false);
  const selectionKey = (ids: Iterable<number>) => [...ids].sort((a, b) => a - b).join(",");
  const [localQuantities, setLocalQuantities] = useState<Record<number, number>>({});

  // Cart state (auth flag + guest items) is client-only, so SSR and the first
  // client render disagree. Show the neutral loading branch until mounted so
  // hydration matches, then swap to real content.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Sync local quantities from server whenever cartItems changes.
  // Server data is always authoritative here — it only arrives after the API responds,
  // so by the time this runs the value is correct. The optimistic update in changeQty
  // still works because it sets localQuantities before the refetch lands.
  useEffect(() => {
    setLocalQuantities(() => {
      const next: Record<number, number> = {};
      cartItems.forEach((item) => { next[item.id] = item.quantity; });
      return next;
    });
  }, [cartItems]);

  // Clear selection when the flyout closes. Opened on the checkout page, it
  // starts with the lines checkout is showing already ticked: the stored
  // selection, or every buyable line when checkout was opened directly.
  useEffect(() => {
    setEdited(false);
    setBaseline(null);
    if (!open) {
      setSelectedIds(new Set());
      return;
    }
    if (pathname !== ROUTES.CHECKOUT) return;
    const buyable = cartItems.filter((i) => !i.unavailable && (i.product?.stockQuantity ?? 0) > 0);
    let stored: number[] = [];
    try {
      const parsed = JSON.parse(sessionStorage.getItem(CHECKOUT_SELECTION_KEY) ?? "null");
      if (Array.isArray(parsed)) stored = parsed.filter((n): n is number => typeof n === "number");
    } catch {
      /* unreadable: treat as no selection */
    }
    const ids = stored.length > 0 ? buyable.filter((i) => stored.includes(i.id)) : buyable;
    setSelectedIds(new Set(ids.map((i) => i.id)));
    setBaseline(selectionKey(ids.map((i) => i.id)));
    // Only on open: later cart refetches mustn't undo the shopper's ticks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const getQty = (item: CartItem) => localQuantities[item.id] ?? item.quantity;

  const allInStock = cartItems.filter((i) => (i.product?.stockQuantity ?? 0) > 0);
  const allSelected =
    allInStock.length > 0 && allInStock.every((i) => selectedIds.has(i.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(allInStock.map((i) => i.id)));
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const changeQty = async (item: CartItem, delta: number) => {
    const stock = item.product?.stockQuantity ?? 0;
    const current = getQty(item);
    const next = Math.min(Math.max(1, current + delta), stock);
    if (next === current) return;

    setLocalQuantities((prev) => ({ ...prev, [item.id]: next }));
    setEdited(true);
    try {
      await updateQuantity(item, next);
    } catch {
      // Revert optimistic update on failure
      setLocalQuantities((prev) => ({ ...prev, [item.id]: current }));
    }
  };

  // Subtotal: selected items only (0 when nothing selected)
  const relevantItems = cartItems.filter((i) => selectedIds.has(i.id));

  const subtotal = relevantItems.reduce(
    (sum, item) => sum + (item.product?.price ?? 0) * getQty(item),
    0
  );

  const unchanged = baseline !== null && !edited && selectionKey(selectedIds) === baseline;

  const handleCheckout = () => {
    sessionStorage.setItem(
      CHECKOUT_SELECTION_KEY,
      JSON.stringify(Array.from(selectedIds))
    );
    window.dispatchEvent(new Event(CHECKOUT_SELECTION_EVENT));
    onClose();
    router.push(ROUTES.CHECKOUT);
  };

  return (
    <ResponsiveFlyout open={open} onClose={onClose}>
        {/* ── Header ── */}
        <div className="h-15.5 flex items-center justify-center shrink-0 lg:border-b-[0.5px] border-line-2">
          <div className="relative pb-2">
            <div className="flex items-center gap-2">
              <Icon
                icon="mdi:shopping-outline"
                width={20}
                height={20}
                className="text-ink"
              />
              <span className="font-inter font-medium text-base leading-none tracking-normal">
                My Cart
              </span>
            </div>
            {/* Underline: runs 20px past icon+text on each side, ends faded */}
            <div className="heading-rule absolute -bottom-0.5 -left-5 -right-5" />
          </div>
        </div>

        {/* ── Body ── */}
        <div className="flex-1 min-h-0 overflow-y-auto py-4 px-6 space-y-5">
          {!mounted || isLoading ? (
            <ListSkeleton rows={3} />
          ) : cartItems.length === 0 ? (
            <EmptyState
              icon="iconoir:simple-cart"
              title="Your cart is empty."
              description="Looks like you haven't added anything to your cart yet."
              buttonText="Explore Products"
            />
          ) : (
            <>
              {/* Select All / Deselect All */}
              <div
                className="flex items-center gap-2 pb-3 border-b border-line cursor-pointer"
                onClick={toggleSelectAll}
              >
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  onClick={(e) => e.stopPropagation()}
                  className="w-4 h-4 accent-primary cursor-pointer"
                />
                <span className="font-inter text-sm text-gray-600">
                  {allSelected ? "Deselect All" : "Select All"}
                </span>
              </div>

              {/* Cart items */}
              {cartItems.map((item, idx) => {
                const product = item.product;
                const isOOS = !product || item.unavailable || product.stockQuantity === 0;
                const seller = item.offer?.vendor
                  ? item.offer.vendor.companyName || item.offer.vendor.firstName
                  : null;
                const primaryImage =
                  product?.images?.find((img) => img.isPrimary)?.imageUrl ??
                  product?.images?.[0]?.imageUrl;
                const stock = product?.stockQuantity ?? 0;
                const qty = getQty(item);
                const isSelected = selectedIds.has(item.id);

                return (
                  <Fragment key={item.id}>
                  <div className="flex items-start gap-3">
                    {/* Checkbox — vertically centered */}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isOOS}
                      data-cursor-disabled="Out of stock"
                      onChange={() => !isOOS && toggleSelect(item.id)}
                      className={`w-4 h-4 self-center shrink-0 accent-primary ${
                        isOOS ? "cursor-not-allowed" : "cursor-pointer"
                      }`}
                    />

                    {/* Image */}
                    <Link href={`${ROUTES.PRODUCT}/${product?.slug}`} onClick={onClose} data-cursor="View" className="relative shrink-0 w-19 h-19 lg:w-30 lg:h-30 border-[0.5px] border-line-2 overflow-hidden block bg-photo">
                      {primaryImage ? (
                        <Image
                          src={primaryImage}
                          alt={product?.name ?? "Product"}
                          fill
                          sizes="(min-width: 1024px) 120px, 76px"
                          className="object-contain"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-100" />
                      )}
                      {isOOS && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#00000080]">
                          <span className="font-inter font-semibold text-[12px] text-white leading-none uppercase text-center px-2">
                            OUT OF STOCK
                          </span>
                        </div>
                      )}
                    </Link>

                    {/* Info: title + stepper */}
                    <div className="flex-1 min-w-0">
                      <Link href={`${ROUTES.PRODUCT}/${product?.slug}`} onClick={onClose}>
                        <p
                          className={`font-montserrat font-medium text-[14px] lg:text-base leading-tight hover:text-primary transition-colors ${
                            isOOS ? "text-ink-3" : "text-foreground"
                          }`}
                        >
                          {product?.name}
                        </p>
                      </Link>
                      <ColorTag name={item.color?.name} hex={item.color?.hexCode} className="mt-1" />
                      {item.unavailable ? (
                        <p className="mt-1 font-inter text-[11px] lg:text-[13px] leading-snug text-(--brand-accent)">
                          No longer available from this seller.{" "}
                          <Link
                            href={`${ROUTES.PRODUCT}/${product?.slug}#offers-heading`}
                            onClick={onClose}
                            className="font-semibold underline underline-offset-2"
                          >
                            See other offers
                          </Link>
                        </p>
                      ) : seller ? (
                        <p className="mt-1 font-inter text-[11px] lg:text-[13px] leading-none text-ink-3">
                          Sold by <span className="text-ink-2">{seller}</span>
                        </p>
                      ) : null}

                      {/* Quantity stepper */}
                      <div className="flex items-center gap-1.5 mt-3">
                        <button
                          onClick={() => changeQty(item, -1)}
                          disabled={isOOS || qty <= 1}
                          data-cursor-disabled={isOOS ? "Out of stock" : "Minimum is 1"}
                          className={`px-[9.5px] py-1.5 lg:p-0 lg:w-8.75 lg:h-8.75 border border-line-2 flex items-center justify-center font-inter text-[9.6px] lg:text-sm font-normal leading-none uppercase lg:normal-case ${
                            isOOS ? "text-ink-3" : ""
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          −
                        </button>
                        <div
                          className={`px-[9.5px] py-1.5 lg:p-0 lg:w-8.75 lg:h-8.75 border border-line-2 flex items-center justify-center font-inter text-[9.6px] lg:text-sm font-normal leading-none uppercase lg:normal-case ${
                            isOOS ? "text-ink-3" : ""
                          }`}
                        >
                          {qty}
                        </div>
                        <button
                          onClick={() => changeQty(item, 1)}
                          disabled={isOOS || qty >= stock}
                          data-cursor-disabled={isOOS ? "Out of stock" : `Only ${stock} in stock`}
                          className={`px-[9.5px] py-1.5 lg:p-0 lg:w-8.75 lg:h-8.75 border border-line-2 flex items-center justify-center font-inter text-[9.6px] lg:text-sm font-normal leading-none uppercase lg:normal-case ${
                            isOOS ? "text-ink-3" : ""
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Delete (top) + price (center) */}
                    <div className="shrink-0 self-stretch flex flex-col items-end">
                      <button
                        onClick={async () => {
                          try {
                            await removeItem(item);
                            setEdited(true);
                            showToast({ icon: "proicons:delete", title: "Removed from Cart!", variant: "negative" });
                          } catch {}
                        }}
                        aria-label="Remove from cart"
                        className="text-gray-400 hover:text-primary transition-colors"
                      >
                        <Icon icon="proicons:delete" className="w-3.5 h-3.5 lg:w-6 lg:h-6" />
                      </button>
                      <div className="flex-1 flex items-center">
                        <span
                          className={`font-montserrat font-semibold text-[12px] lg:text-base leading-none ${
                            isOOS ? "text-ink-3" : "text-foreground"
                          }`}
                        >
                          {rs(Number(product?.price ?? 0) * qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                  {idx < cartItems.length - 1 && (
                    <div className="lg:hidden ml-7 border-t border-line" />
                  )}
                  </Fragment>
                );
              })}
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="shrink-0 px-6 pt-4 pb-8 lg:pb-4 border-t-[0.5px] border-line-2 space-y-3">
          {/* Total + Shipping rows */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-montserrat lg:font-inter font-medium text-[14px] lg:text-base leading-none">
                Total
              </span>
              <span className="font-montserrat font-semibold text-[14px] lg:text-base leading-none">
                {rs(subtotal)}
              </span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="font-montserrat lg:font-inter font-medium text-[14px] lg:text-base leading-none shrink-0">
                Shipping
              </span>
              <span className="font-montserrat font-light lg:font-normal text-[14px] lg:text-base text-ink-2 leading-none text-right">
                Cost will appear on checkout
              </span>
            </div>
          </div>

          {/* Checkout button */}
          <button
            onClick={handleCheckout}
            disabled={selectedIds.size === 0 || unchanged}
            data-cursor-disabled={selectedIds.size === 0 ? "Select items first" : "No changes to checkout"}
            className="w-full bg-primary text-primary-foreground font-inter font-medium text-[10px] lg:text-base leading-none lg:leading-6 uppercase rounded-[3px] h-6 lg:h-auto px-2 lg:px-2.5 py-0 lg:py-1.5 flex items-center justify-center hover:bg-(--primary-hover) active:bg-(--primary-active) transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            CHECKOUT
          </button>
        </div>
    </ResponsiveFlyout>
  );
}
