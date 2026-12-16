"use client";

import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/lib/redux/store";
import { CartItem } from "@/types/cart.types";
import { Offer, Product } from "@/types/product.types";
import {
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateCartItemMutation,
  useRemoveFromCartMutation,
} from "./cartApi";
import {
  addGuestCartItem,
  setGuestCartQty,
  removeGuestCartItem,
} from "./guestCartSlice";

const EMPTY: CartItem[] = [];

/**
 * Just the "add to cart" action, for components that never show the cart
 * (product cards, the product page, compare, wishlist). Unlike useCart it
 * doesn't subscribe to the cart's contents, so adding an item doesn't
 * re-render every card on the page.
 */
export function useAddToCart() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((s: RootState) => s.auth.isAuthenticated);
  const [addToCart] = useAddToCartMutation();

  /**
   * Add a product to the cart. `offer` is the seller to buy from (product page);
   * without it the line buys the product's cheapest in-stock offer, which is
   * the "From" price product cards show.
   */
  return async (product: Product, quantity = 1, colorId?: number, offer?: Offer | null) => {
    const offerId = offer?.id ?? product.cheapestOfferId ?? undefined;
    if (isAuthenticated) {
      await addToCart({ productId: product.id, quantity, colorId, offerId }).unwrap();
    } else {
      dispatch(addGuestCartItem({ product, quantity, colorId, offer }));
    }
  };
}

/**
 * Unified cart hook. For authenticated users it reads/writes the server cart
 * via RTK Query; for guests it reads/writes a localStorage-backed slice. All
 * consumers use the same interface and never branch on auth themselves.
 */
export function useCart() {
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((s: RootState) => s.auth.isAuthenticated);
  const guestItems = useSelector((s: RootState) => s.guestCart.items);

  const { data: serverItems = EMPTY, isLoading } = useGetCartQuery(undefined, {
    skip: !isAuthenticated,
  });
  const addItem = useAddToCart();
  const [updateCartItem] = useUpdateCartItemMutation();
  const [removeFromCart] = useRemoveFromCartMutation();

  const items = isAuthenticated ? serverItems : guestItems;

  const updateQuantity = async (item: CartItem, quantity: number) => {
    if (isAuthenticated) {
      await updateCartItem({ id: item.id, data: { quantity } }).unwrap();
    } else {
      dispatch(setGuestCartQty({ id: item.id, quantity }));
    }
  };

  const removeItem = async (item: CartItem) => {
    if (isAuthenticated) {
      await removeFromCart(item.id).unwrap();
    } else {
      dispatch(removeGuestCartItem(item.id));
    }
  };

  return {
    items,
    isLoading: isAuthenticated ? isLoading : false,
    isGuest: !isAuthenticated,
    addItem,
    updateQuantity,
    removeItem,
  };
}
