import type { MetadataRoute } from "next";
import {
  getAllProductSlugs,
  getAllCategorySlugs,
  getAllBrandSlugs,
} from "@/lib/server/catalog";
import { SITE_URL as SITE } from "@/lib/seo/jsonld";
import { getVendorSlugs } from "@/lib/server/vendors";
import { getPublishedGuides } from "@/lib/server/guides";

// Regenerate at most hourly so new products/categories/brands appear without a
// redeploy.
export const revalidate = 3600;

// NOTE: this is a single sitemap. If the catalog ever exceeds ~5000 URLs, switch
// to Next's generateSitemaps() to emit a sitemap index (/sitemap/[id].xml).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE}/products`, changeFrequency: "daily", priority: 0.8 },
    { url: `${SITE}/brands`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/terms`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/policies`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const [products, categories, brands, vendors, guides] = await Promise.all([
    getAllProductSlugs(),
    getAllCategorySlugs(),
    getAllBrandSlugs(),
    getVendorSlugs(),
    getPublishedGuides(),
  ]);

  const vendorRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE}/vendors`, changeFrequency: "weekly", priority: 0.6 },
    ...vendors.map((v) => ({
      url: `${SITE}/vendors/${v.vendorSlug}`,
      lastModified: v.updatedAt ? new Date(v.updatedAt) : undefined,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((c) => ({
    url: `${SITE}/category/${c.slug}`,
    lastModified: c.updatedAt ? new Date(c.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const brandRoutes: MetadataRoute.Sitemap = brands.map((b) => ({
    url: `${SITE}/brand/${b.slug}`,
    lastModified: b.updatedAt ? new Date(b.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE}/product/${p.slug}`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : undefined,
    changeFrequency: "weekly",
    priority: 0.8,
    // Product photos, so they can show up in Google Images.
    ...(p.images?.length ? { images: p.images } : {}),
  }));

  // Published guides only (drafts aren't returned by the API).
  const guideRoutes: MetadataRoute.Sitemap = guides.length
    ? [
        { url: `${SITE}/guides`, changeFrequency: "weekly", priority: 0.6 },
        ...guides.map((g) => ({
          url: `${SITE}/guides/${g.slug}`,
          lastModified: new Date(g.updatedAt),
          changeFrequency: "monthly" as const,
          priority: 0.7,
          ...(g.coverImageUrl ? { images: [g.coverImageUrl] } : {}),
        })),
      ]
    : [];

  return [...staticRoutes, ...categoryRoutes, ...brandRoutes, ...vendorRoutes, ...guideRoutes, ...productRoutes];
}
