import { cache } from "react";
import { serverApiBase } from "@/lib/serverApi";
import { CATALOG_TAG } from "@/lib/server/catalog";

/*
 * Public vendor pages: the directory (/vendors) and each vendor's page
 * (/vendors/<slug>). Fetched on the server with the catalogue's 1-hour cache,
 * refreshed when the catalogue changes.
 */

export interface PublicVendor {
  id: number;
  companyName: string | null;
  firstName: string | null;
  logoUrl: string | null;
  vendorSlug: string;
  isAuthorized: boolean;
  shopAddress: string | null;
  mapUrl: string | null;
  phone: string | null;
  createdAt: string;
  offerCount?: number;
}

export interface VendorOfferItem {
  id: number;
  price: string | number;
  originalPrice: string | number | null;
  stockQuantity: number;
  sponsored: boolean;
  deliveryNote: string | null;
  warrantyNote: string | null;
  /** This seller's stock per colour. */
  colorStocks?: { colorId: number; stockQuantity: number }[];
  product: {
    id: number;
    name: string;
    slug: string;
    brand: { name: string; slug: string } | null;
    category: { name: string; slug: string } | null;
    images: { imageUrl: string; altText: string | null }[];
    colors?: { id: number; name: string; hexCode: string | null; imageUrl: string | null }[];
  };
}

export interface Paged<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
}

export const vendorName = (v: Pick<PublicVendor, "companyName" | "firstName">) => v.companyName || v.firstName || "Seller";

async function get<T>(path: string): Promise<T | null> {
  try {
    const base = await serverApiBase();
    const res = await fetch(`${base}${path}`, { next: { revalidate: 3600, tags: [CATALOG_TAG] } });
    if (!res.ok) return null;
    return ((await res.json()) as { data: T }).data;
  } catch {
    return null;
  }
}

export const getVendors = cache(
  async (opts: { q?: string; authorized?: boolean; page?: number }): Promise<Paged<PublicVendor>> => {
    const sp = new URLSearchParams({ limit: "24", page: String(opts.page ?? 1) });
    if (opts.q) sp.set("q", opts.q);
    if (opts.authorized) sp.set("authorized", "true");
    const data = await get<{ vendors: PublicVendor[]; pagination: { page: number; totalPages: number; total: number } }>(
      `/vendors?${sp.toString()}`,
    );
    return {
      items: data?.vendors ?? [],
      page: data?.pagination.page ?? 1,
      totalPages: data?.pagination.totalPages ?? 0,
      total: data?.pagination.total ?? 0,
    };
  },
);

export const getVendorBySlug = cache(
  async (slug: string, opts: { q?: string; page?: number } = {}) => {
    const sp = new URLSearchParams({ limit: "30", page: String(opts.page ?? 1) });
    if (opts.q) sp.set("q", opts.q);
    const data = await get<{
      vendor: PublicVendor;
      offers: VendorOfferItem[];
      pagination: { page: number; totalPages: number; total: number };
    }>(`/vendors/${encodeURIComponent(slug)}?${sp.toString()}`);
    if (!data) return null;
    return {
      vendor: data.vendor,
      offers: { items: data.offers, page: data.pagination.page, totalPages: data.pagination.totalPages, total: data.pagination.total },
    };
  },
);

export const getVendorSlugs = cache(async () => {
  return (await get<{ vendorSlug: string; updatedAt: string }[]>("/vendors/sitemap/slugs")) ?? [];
});
