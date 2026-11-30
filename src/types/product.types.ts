import { Category } from "@/lib/redux/features/categories/categoriesApi";

/** One question/answer pair for product and category FAQs. */
export interface Faq {
  question: string;
  answer: string;
}

// Mirrors the backend Product model (prisma/schema.prisma).
export interface Product {
  id: number;
  name: string;
  slug: string;
  longDescription: string | null;
  price: number;
  originalPrice: number | null;
  costPrice: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  sku: string | null;
  brandId: number | null;
  categoryId: number | null;
  /** Owning vendor's user id. null = legacy/platform-owned (managed by superadmin). */
  ownerId: number | null;
  isActive: boolean;
  isFeatured: boolean;
  homepageFeature: boolean;
  countryOfOrigin: string | null;
  badges: string[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  /** Optional FAQ shown on the product page (and as FAQPage schema). */
  faqs?: Faq[] | null;
  createdAt: string;
  updatedAt: string;
  brand?: Brand;
  category?: Category;
  images?: ProductImage[];
  specifications?: ProductSpecification[];
  /** Optional color variants, each with its own stock. Empty = simple product. */
  colors?: ProductColor[];
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
  discountPercentage?: number;
  /** Marketplace: number of vendors selling it (list/compare responses). */
  offerCount?: number;
  /** The cheapest in-stock offer (list responses): what a product card buys. */
  cheapestOfferId?: number | null;
  /** Every active offer, ranked (product page): sponsored, cheapest in stock, out of stock last. */
  offers?: Offer[];
  /** Admin catalogue list: vendors sponsoring this product right now. */
  boostedBy?: { vendorId: number; vendorName: string | null; until: string }[];
  /** Admin catalogue list: the signed-in vendor's own offer for this product, if any. */
  myOffer?: { id: number; price: number | string; stockQuantity: number; isActive: boolean } | null;
}

/** A vendor as shown next to their offer. */
export interface OfferVendor {
  id: number;
  companyName: string | null;
  firstName: string | null;
  logoUrl: string | null;
  vendorSlug: string | null;
  isAuthorized: boolean;
  shopAddress: string | null;
  mapUrl: string | null;
  phone: string | null;
}

/** A vendor's price, stock and terms for a product. Money may arrive as a string (Decimal). */
export interface Offer {
  id: number;
  productId: number;
  vendorId: number;
  price: number | string;
  originalPrice: number | string | null;
  stockQuantity: number;
  lowStockThreshold: number;
  deliveryNote: string | null;
  warrantyNote: string | null;
  sponsoredUntil: string | null;
  isActive: boolean;
  colorStocks: { colorId: number; stockQuantity: number }[];
  vendor: OfferVendor;
}

// A saved color variant (returned by the API).
export interface ProductColor {
  id: number;
  name: string;
  hexCode: string | null;
  sku: string | null;
  imageUrl: string | null;
  stockQuantity: number;
  displayOrder: number;
}

// A color variant as sent to the create/update API. `id` keeps an existing
// colour on update; stock is set per vendor offer, not here.
export interface ProductColorInput {
  id?: number;
  name: string;
  hexCode?: string;
  sku?: string;
  imageUrl?: string;
  displayOrder?: number;
}

// Matches the backend CreateProductRequest / UpdateProductRequest contract.
export interface CreateProductRequest {
  name: string;
  longDescription?: string;
  lowStockThreshold?: number;
  sku?: string;
  brandId?: number;
  categoryId?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  homepageFeature?: boolean;
  colors?: ProductColorInput[];
  countryOfOrigin?: string;
  metaTitle?: string;
  metaDescription?: string;
  faqs?: Faq[] | null;
  images?: {
    imageUrl: string;
    altText?: string;
    isPrimary: boolean;
    displayOrder: number;
  }[];
  specifications?: {
    key: string;
    value: string;
  }[];
}

export interface ProductImage {
  id: number;
  productId: number;
  imageUrl: string;
  altText: string | null;
  isPrimary: boolean;
  displayOrder: number;
  createdAt: string;
}

export interface ProductSpecification {
  id: number;
  productId: number;
  key: string;
  value: string;
  createdAt: string;
}

export interface Brand {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  isFeatured: boolean;
  /** Vendor this brand is reserved for. null = unclaimed. */
  ownerId?: number | null;
  createdAt: string;
  updatedAt: string;
}

// Remove this - it's now imported from categoriesApi
// export interface Category {
//   id: number;
//   name: string;
//   slug: string;
//   description: string | null;
//   imageUrl: string | null;
//   parentId: number | null;
//   level: number;
//   displayOrder: number;
//   isActive: boolean;
//   createdAt: string;
//   updatedAt: string;
// }
