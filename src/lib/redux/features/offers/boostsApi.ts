"use client";

import { productsApi } from "../products/productsApi";

/*
 * Boosts (sponsored offers): vendors request a 7/15/30-day boost for an offer,
 * the superadmin approves or rejects it. Approving changes the offer order on
 * product pages, so these share the "Offers"/"Products" tags.
 */

export type BoostStatus = "pending" | "approved" | "rejected" | "cancelled";
export const BOOST_DAYS = [7, 15, 30] as const;

export interface BoostRequest {
  id: number;
  offerId: number;
  vendorId: number;
  days: number;
  status: BoostStatus;
  note: string | null;
  startsAt: string | null;
  endsAt: string | null;
  reviewedAt: string | null;
  createdAt: string;
  vendor: { id: number; companyName: string | null; email: string };
  offer: {
    id: number;
    price: number | string;
    stockQuantity: number;
    isActive: boolean;
    sponsoredUntil: string | null;
    product: { id: number; name: string; slug: string };
  };
}

interface BoostListResponse {
  status: string;
  data: { boosts: BoostRequest[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
}

const boostsApi = productsApi.enhanceEndpoints({ addTagTypes: ["Offers", "Boosts"] }).injectEndpoints({
  endpoints: (builder) => ({
    getBoosts: builder.query<BoostListResponse, { status?: BoostStatus | ""; page?: number }>({
      query: ({ status, page }) => {
        const sp = new URLSearchParams({ limit: "20", page: String(page ?? 1) });
        if (status) sp.set("status", status);
        return `/boosts?${sp.toString()}`;
      },
      providesTags: ["Boosts"],
    }),
    requestBoost: builder.mutation<{ data: BoostRequest }, { offerId: number; days: number; note?: string }>({
      query: (body) => ({ url: "/boosts", method: "POST", body }),
      invalidatesTags: ["Boosts"],
    }),
    cancelBoost: builder.mutation<void, number>({
      query: (id) => ({ url: `/boosts/${id}/cancel`, method: "PATCH" }),
      invalidatesTags: ["Boosts"],
    }),
    approveBoost: builder.mutation<void, number>({
      query: (id) => ({ url: `/boosts/${id}/approve`, method: "PATCH" }),
      invalidatesTags: ["Boosts", "Offers", "Products"],
    }),
    rejectBoost: builder.mutation<void, { id: number; note?: string }>({
      query: ({ id, note }) => ({ url: `/boosts/${id}/reject`, method: "PATCH", body: { note } }),
      invalidatesTags: ["Boosts"],
    }),
    stopBoost: builder.mutation<void, number>({
      query: (offerId) => ({ url: `/boosts/offer/${offerId}/stop`, method: "PATCH" }),
      invalidatesTags: ["Boosts", "Offers", "Products"],
    }),
  }),
});

export const {
  useGetBoostsQuery,
  useRequestBoostMutation,
  useCancelBoostMutation,
  useApproveBoostMutation,
  useRejectBoostMutation,
  useStopBoostMutation,
} = boostsApi;
