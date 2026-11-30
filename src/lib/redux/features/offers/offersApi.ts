"use client";

import { productsApi } from "../products/productsApi";
import type { Offer } from "@/types/product.types";

/*
 * Vendor offers (marketplace): a vendor's price, stock and terms for a
 * catalogue product. Injected into productsApi so changing an offer also
 * refreshes product lists (both share the "Products" tag).
 */

/** An offer as a vendor (or the superadmin) manages it. */
export interface ManagedOffer extends Omit<Offer, "vendor"> {
  sku: string | null;
  createdAt: string;
  updatedAt: string;
  vendor: { id: number; companyName: string | null; email: string; vendorSlug: string | null; isAuthorized: boolean };
  product: {
    id: number;
    name: string;
    slug: string;
    isActive: boolean;
    price: number | string;
    brand: { id: number; name: string } | null;
    category: { id: number; name: string } | null;
    images: { imageUrl: string }[];
    colors: { id: number; name: string; hexCode: string | null }[];
    _count: { offers: number };
  };
}

export interface OfferInput {
  price: number;
  originalPrice?: number | null;
  stockQuantity?: number;
  lowStockThreshold?: number;
  colorStocks?: { colorId: number; stockQuantity: number }[];
  sku?: string | null;
  deliveryNote?: string | null;
  warrantyNote?: string | null;
  isActive?: boolean;
}

interface OfferListResponse {
  status: string;
  data: {
    offers: ManagedOffer[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  };
}

export type OfferStatusFilter = "" | "active" | "hidden" | "out_of_stock" | "low_stock" | "sponsored";

const offersApi = productsApi.enhanceEndpoints({ addTagTypes: ["Offers"] }).injectEndpoints({
  endpoints: (builder) => ({
    getOffers: builder.query<
      OfferListResponse,
      { page?: number; limit?: number; q?: string; status?: OfferStatusFilter; vendorId?: number; productId?: number }
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.append(k, String(v));
        return `/offers?${sp.toString()}`;
      },
      providesTags: ["Offers"],
    }),
    createOffer: builder.mutation<{ data: ManagedOffer }, OfferInput & { productId: number }>({
      query: (body) => ({ url: "/offers", method: "POST", body }),
      invalidatesTags: ["Offers", "Products"],
    }),
    updateOffer: builder.mutation<{ data: ManagedOffer }, { id: number; data: Partial<OfferInput> }>({
      query: ({ id, data }) => ({ url: `/offers/${id}`, method: "PUT", body: data }),
      invalidatesTags: ["Offers", "Products"],
    }),
    deleteOffer: builder.mutation<void, number>({
      query: (id) => ({ url: `/offers/${id}`, method: "DELETE" }),
      invalidatesTags: ["Offers", "Products"],
    }),
  }),
});

export const { useGetOffersQuery, useCreateOfferMutation, useUpdateOfferMutation, useDeleteOfferMutation } = offersApi;
