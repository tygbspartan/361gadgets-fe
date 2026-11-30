// Vendor = a User with role "admin" managed by a superadmin.
// Password hashes / tokens are never returned (backend ADMIN_SELECT whitelist).

export interface Vendor {
  id: number;
  email: string;
  companyName: string | null;
  logoUrl: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  role: "admin" | "superadmin";
  isActive: boolean;
  isEmailVerified: boolean;
  createdById: number | null;
  // Public profile (marketplace): page /vendors/<vendorSlug>, shop address,
  // Google Maps link, and the "Authorised" badge (superadmin only).
  vendorSlug: string | null;
  shopAddress: string | null;
  mapUrl: string | null;
  isAuthorized: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Vendor detail includes counts of resources they own. */
export interface VendorDetail extends Vendor {
  _count?: {
    vendorOffers: number;
    ownedDiscounts: number;
  };
  // Some backends flatten the counts; support both shapes.
  ownedProductsCount?: number;
  ownedDiscountsCount?: number;
}

export interface CreateVendorDto {
  email: string;
  password: string;
  companyName?: string;
  logoUrl?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  shopAddress?: string;
  mapUrl?: string;
  isAuthorized?: boolean;
}

export interface UpdateVendorDto {
  companyName?: string;
  logoUrl?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  vendorSlug?: string;
  shopAddress?: string | null;
  mapUrl?: string | null;
  isAuthorized?: boolean;
}

export interface VendorFilters {
  isActive?: boolean;
  search?: string;
}

// API response wrappers — all follow { status, message, data }.
export interface VendorsApiResponse {
  status: string;
  message: string;
  // List endpoint returns a plain array (no pagination in the spec).
  data: Vendor[];
}

export interface SingleVendorApiResponse {
  status: string;
  message: string;
  data: VendorDetail;
}
