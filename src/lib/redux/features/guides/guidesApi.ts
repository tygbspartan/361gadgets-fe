import { createApi } from "@reduxjs/toolkit/query/react";
import { baseQueryWithAuth } from "../../baseQuery";
import type { AdminGuide, Guide, GuideInput } from "@/types/guide.types";

/* Admin side of the buying guides (superadmin only). The storefront reads
   published guides on the server (lib/server/guides.ts). */
export const guidesApi = createApi({
  reducerPath: "guidesApi",
  baseQuery: baseQueryWithAuth,
  tagTypes: ["Guides"],
  endpoints: (builder) => ({
    getAdminGuides: builder.query<{ status: string; data: AdminGuide[] }, void>({
      query: () => "/guides/admin/list",
      providesTags: ["Guides"],
    }),

    getGuideById: builder.query<{ status: string; data: Guide }, number>({
      query: (id) => `/guides/${id}`,
      providesTags: (result, error, id) => [{ type: "Guides", id }],
    }),

    createGuide: builder.mutation<{ status: string; data: Guide }, GuideInput>({
      query: (body) => ({ url: "/guides", method: "POST", body }),
      invalidatesTags: ["Guides"],
    }),

    updateGuide: builder.mutation<{ status: string; data: Guide }, { id: number; guide: GuideInput }>({
      query: ({ id, guide }) => ({ url: `/guides/${id}`, method: "PUT", body: guide }),
      invalidatesTags: (result, error, { id }) => [{ type: "Guides", id }, "Guides"],
    }),

    deleteGuide: builder.mutation<{ status: string; data: null }, number>({
      query: (id) => ({ url: `/guides/${id}`, method: "DELETE" }),
      invalidatesTags: ["Guides"],
    }),

    // Cover image (multipart/form-data, field "cover").
    uploadGuideCover: builder.mutation<{ status: string; data: Guide }, { id: number; body: FormData }>({
      query: ({ id, body }) => ({ url: `/guides/${id}/cover/upload`, method: "POST", body }),
      invalidatesTags: (result, error, { id }) => [{ type: "Guides", id }, "Guides"],
    }),

    deleteGuideCover: builder.mutation<{ status: string; data: Guide }, number>({
      query: (id) => ({ url: `/guides/${id}/cover`, method: "DELETE" }),
      invalidatesTags: (result, error, id) => [{ type: "Guides", id }, "Guides"],
    }),
  }),
});

export const {
  useGetAdminGuidesQuery,
  useGetGuideByIdQuery,
  useCreateGuideMutation,
  useUpdateGuideMutation,
  useDeleteGuideMutation,
  useUploadGuideCoverMutation,
  useDeleteGuideCoverMutation,
} = guidesApi;
