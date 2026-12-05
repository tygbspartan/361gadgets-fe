import type { Faq } from "@/types/product.types";

/** A guide as listed on /guides and in the sitemap (no body). */
export interface GuideSummary {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  authorName: string | null;
  publishedAt: string | null;
  updatedAt: string;
}

/** A full guide: the public page and the admin editor. */
export interface Guide extends GuideSummary {
  metaTitle: string | null;
  metaDescription: string | null;
  body: string;
  faqs: Faq[] | null;
  isPublished: boolean;
  createdAt: string;
}

/** A row in the admin list. */
export interface AdminGuide extends GuideSummary {
  isPublished: boolean;
  createdAt: string;
}

export interface GuideInput {
  title?: string;
  slug?: string;
  excerpt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  authorName?: string | null;
  body?: string;
  faqs?: Faq[] | null;
  isPublished?: boolean;
}
