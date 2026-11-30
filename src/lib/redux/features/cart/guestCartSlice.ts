"use client";

import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { CartItem } from "@/types/cart.types";
import { Offer, Product } from "@/types/product.types";

const STORAGE_KEY = "guest_cart";

interface GuestCartState {
  items: CartItem[];
}

const initialState: GuestCartState = { items: [] };

function persist(items: CartItem[]) {
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }
}

// A guest cart line's id, stable per product + colour + offer, so the same
// product from two sellers (or in two colours) is two lines. Without an offer
// it keeps the old formula, so lines saved before offers existed still match.
function guestLineId(productId: number, colorId?: number, offerId?: number | null): number {
  const base = colorId ? productId * 1_000_000 + colorId : productId;
  if (!offerId) return base;
  // FNV-1a over "base:offer", kept to a positive 31-bit integer.
  let h = 0x811c9dc5;
  for (const ch of `${base}:${offerId}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 1) || 1;
}

/** The offer a guest line buys from: the one picked, or the product's cheapest. */
function lineOffer(product: Product, offer?: Offer | null): Offer | null {
  if (offer) return offer;
  const id = product.cheapestOfferId;
  return (id && product.offers?.find((o) => o.id === id)) || null;
}

// Build a CartItem from a Product (+ optional color). For guests the line id is
// derived from product/color, with a userId of 0. The snapshot mirrors the API
// shape so the flyout/checkout render identically whether local or remote.
export function buildGuestCartItem(
  product: Product,
  quantity: number,
  colorId?: number,
  pickedOffer?: Offer | null
): CartItem {
  const now = new Date().toISOString();
  const color =
    colorId != null ? product.colors?.find((c) => c.id === colorId) : undefined;
  // Price and stock come from the offer when we know it (product page); a
  // product card only knows the cheapest offer's id and price (the summary).
  const offer = lineOffer(product, pickedOffer);
  const offerId = offer?.id ?? product.cheapestOfferId ?? null;
  const offerStock = offer
    ? color
      ? offer.colorStocks.find((c) => c.colorId === color.id)?.stockQuantity ?? 0
      : offer.stockQuantity
    : undefined;
  const price = offer ? Number(offer.price) : product.price;
  const originalPrice = offer ? (offer.originalPrice != null ? Number(offer.originalPrice) : null) : product.originalPrice;
  return {
    id: guestLineId(product.id, colorId, offerId),
    userId: 0,
    productId: product.id,
    quantity,
    colorId: color ? color.id : null,
    offerId,
    offer,
    color: color
      ? {
          id: color.id,
          name: color.name,
          hexCode: color.hexCode,
          stockQuantity: offerStock ?? color.stockQuantity,
        }
      : null,
    createdAt: now,
    updatedAt: now,
    product: {
      id: product.id,
      name: product.name,
      slug: product.slug,
      price,
      originalPrice,
      stockQuantity: offerStock ?? product.stockQuantity,
      lowStockThreshold: product.lowStockThreshold,
      images: product.images?.map((img) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText,
        isPrimary: img.isPrimary,
      })),
      brand: product.brand
        ? { id: product.brand.id, name: product.brand.name, slug: product.brand.slug }
        : undefined,
    },
  };
}

const guestCartSlice = createSlice({
  name: "guestCart",
  initialState,
  reducers: {
    // Hydrate from localStorage (dispatched once on app mount, after the
    // server render, to avoid a hydration mismatch).
    loadGuestCart: (state) => {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          try {
            state.items = JSON.parse(raw);
          } catch {
            state.items = [];
          }
        }
      }
    },
    addGuestCartItem: (
      state,
      action: PayloadAction<{ product: Product; quantity: number; colorId?: number; offer?: Offer | null }>
    ) => {
      const { product, quantity, colorId, offer } = action.payload;
      const line = buildGuestCartItem(product, quantity, colorId, offer);
      const existing = state.items.find((i) => i.id === line.id);
      // Stock cap: the offer's stock (for the colour) when known.
      const cap = line.color?.stockQuantity ?? line.product?.stockQuantity ?? undefined;
      if (existing) {
        const next = cap
          ? Math.min(existing.quantity + quantity, cap)
          : existing.quantity + quantity;
        // Refresh the snapshot (price/stock/images may have changed) and qty.
        const rebuilt = buildGuestCartItem(product, next, colorId, offer);
        existing.quantity = next;
        existing.product = rebuilt.product;
        existing.color = rebuilt.color;
        existing.offer = rebuilt.offer;
        existing.offerId = rebuilt.offerId;
        existing.updatedAt = rebuilt.updatedAt;
      } else {
        state.items.push(line);
      }
      persist(state.items);
    },
    setGuestCartQty: (
      state,
      action: PayloadAction<{ id: number; quantity: number }>
    ) => {
      const item = state.items.find((i) => i.id === action.payload.id);
      if (item) {
        item.quantity = action.payload.quantity;
        persist(state.items);
      }
    },
    removeGuestCartItem: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter((i) => i.id !== action.payload);
      persist(state.items);
    },
    removeGuestCartItems: (state, action: PayloadAction<number[]>) => {
      const ids = new Set(action.payload);
      state.items = state.items.filter((i) => !ids.has(i.id));
      persist(state.items);
    },
    clearGuestCart: (state) => {
      state.items = [];
      persist(state.items);
    },
  },
});

export const {
  loadGuestCart,
  addGuestCartItem,
  setGuestCartQty,
  removeGuestCartItem,
  removeGuestCartItems,
  clearGuestCart,
} = guestCartSlice.actions;

export default guestCartSlice.reducer;
