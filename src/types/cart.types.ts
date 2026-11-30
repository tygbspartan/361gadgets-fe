import type { Offer } from "@/types/product.types";

export interface CartItem {
  id: number;
  userId: number;
  productId: number;
  quantity: number;
  colorId?: number | null;
  /** The vendor offer this line buys from (a guest line may leave it to the server). */
  offerId?: number | null;
  offer?: Offer | null;
  /** The offer was removed or hidden: "no longer available from this seller". */
  unavailable?: boolean;
  color?: {
    id: number;
    name: string;
    hexCode: string | null;
    stockQuantity: number;
  } | null;
  createdAt: string;
  updatedAt: string;
  product?: {
    id: number;
    name: string;
    slug: string;
    price: number;
    originalPrice: number | null;
    stockQuantity: number;
    lowStockThreshold: number;
    images?: Array<{
      id: number;
      imageUrl: string;
      altText: string | null;
      isPrimary: boolean;
    }>;
    brand?: {
      id: number;
      name: string;
      slug: string;
    };
  };
}

// ← UPDATE THIS
export interface CartApiResponse {
  status: string;
  message: string;
  data: {
    items: CartItem[];
    summary: {
      totalItems: number;
      subtotal: number;
      estimatedTotal: number;
    };
  };
}

export interface AddToCartRequest {
  productId: number;
  quantity: number;
  colorId?: number;
  offerId?: number;
}

export interface UpdateCartRequest {
  quantity: number;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  itemCount: number;
}
