export interface WishlistItem {
  id: number;
  userId: number;
  productId: number;
  createdAt: string;
  product?: {
    id: number;
    name: string;
    slug: string;
    price: string;
    originalPrice: string | null;
    stockQuantity: number;
    lowStockThreshold: number;
    stockStatus?: string;
    images?: Array<{
      id: number;
      productId: number;
      imageUrl: string;
      altText: string | null;
      isPrimary: boolean;
      displayOrder: number;
    }>;
    brand?: {
      id: number;
      name: string;
      slug: string;
    };
    category?: {
      id: number;
      name: string;
      slug: string;
    };
    /** Colour variants; moving a coloured product to the cart needs one. */
    colors?: WishlistColor[];
  };
}

export interface WishlistColor {
  id: number;
  name: string;
  hexCode: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}

export interface WishlistApiResponse {
  status: string;
  message: string;
  data: WishlistItem[];
}

export interface AddToWishlistRequest {
  productId: number;
}

export interface MoveToCartRequest {
  quantity: number;
}

export interface MoveToCartResponse {
  status: string;
  message: string;
  data: any;
}

export interface BulkMoveToCartItem {
  wishlistItemId: number;
  quantity: number;
  /** Required when the product has colours. */
  colorId?: number;
}

export interface BulkMoveToCartRequest {
  items: BulkMoveToCartItem[];
}

export interface BulkMoveToCartResponse {
  status: string;
  message: string;
  data: {
    movedCount: number;
    failedCount: number;
    failedItems?: Array<{ wishlistItemId: number; reason: string }>;
  };
}
