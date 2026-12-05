import { cache } from "react";
import { serverApiBase } from "@/lib/serverApi";
import { CATALOG_TAG } from "@/lib/server/catalog";
import type { Guide, GuideSummary } from "@/types/guide.types";

/* Guides are fetched with the catalog tag, so the backend's revalidate call
   (sent when a guide is saved) refreshes /guides and the sitemap at once. */

export async function getPublishedGuides(): Promise<GuideSummary[]> {
  try {
    const base = await serverApiBase();
    const res = await fetch(`${base}/guides`, { next: { revalidate: 3600, tags: [CATALOG_TAG] } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as GuideSummary[]) : [];
  } catch {
    return [];
  }
}

// cache(): generateMetadata and the page share one request.
export const getGuideBySlug = cache(async (slug: string): Promise<Guide | null> => {
  try {
    const base = await serverApiBase();
    const res = await fetch(`${base}/guides/slug/${encodeURIComponent(slug)}`, {
      next: { revalidate: 3600, tags: [CATALOG_TAG] },
    });
    if (!res.ok) return null; // 404 = draft or missing
    const json = await res.json();
    return (json?.data as Guide) ?? null;
  } catch {
    return null;
  }
});
