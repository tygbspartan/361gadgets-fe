import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SITE_URL, SITE_NAME, buildBreadcrumbJsonLd, toPlainText, truncate } from "@/lib/seo/jsonld";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import FaqSection from "@/components/seo/FaqSection";
import GuideBody, { guideHeadings, guideProductSlugs } from "@/components/guides/GuideBody";
import { getGuideBySlug } from "@/lib/server/guides";
import { getProductBySlug } from "@/lib/server/catalog";
import { ROUTES } from "@/constants/routes";
import type { Guide } from "@/types/guide.types";
import type { Product } from "@/types/product.types";

/* No loading.tsx here on purpose: a streamed page answers 200 before
   notFound() runs, and a missing guide must return a real 404. */

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

function descriptionOf(guide: Guide): string {
  return truncate(
    toPlainText(guide.metaDescription) ||
      toPlainText(guide.excerpt) ||
      toPlainText(guide.body.replace(/^#+\s.*$/gm, "").replace(/\{\{[^}]*\}\}/g, ""))
  );
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) return { title: "Page not found", robots: { index: false } };

  const title = guide.metaTitle?.trim() || `${guide.title} | ${SITE_NAME}`;
  const description = descriptionOf(guide);
  const path = `${ROUTES.GUIDES}/${guide.slug}`;
  const images = guide.coverImageUrl ? [{ url: guide.coverImageUrl, alt: guide.title }] : [DEFAULT_OG_IMAGE];

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "article",
      images,
      ...(guide.publishedAt ? { publishedTime: guide.publishedAt } : {}),
      modifiedTime: guide.updatedAt,
    },
    twitter: { card: "summary_large_image", title, description, images: images.map((i) => i.url) },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = await getGuideBySlug(slug);
  if (!guide) notFound();

  // Products shown as cards; ones missing or hidden are simply left out.
  const slugs = guideProductSlugs(guide.body);
  const found = await Promise.all(slugs.map((s) => getProductBySlug(s)));
  const products: Record<string, Product> = {};
  found.forEach((p, i) => {
    if (p) products[slugs[i]] = p;
  });
  const productList = slugs.map((s) => products[s]).filter(Boolean);

  const headings = guideHeadings(guide.body);
  const url = `${SITE_URL}${ROUTES.GUIDES}/${guide.slug}`;
  const author = guide.authorName?.trim();

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: descriptionOf(guide),
    url,
    mainEntityOfPage: url,
    ...(guide.coverImageUrl ? { image: [guide.coverImageUrl] } : {}),
    ...(guide.publishedAt ? { datePublished: guide.publishedAt } : {}),
    dateModified: guide.updatedAt,
    author: author
      ? { "@type": "Person", name: author }
      : { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    publisher: { "@id": `${SITE_URL}/#organization` },
    // The products the guide recommends, in order.
    ...(productList.length
      ? {
          mentions: productList.map((p) => ({
            "@type": "Product",
            name: p.name,
            url: `${SITE_URL}/product/${p.slug}`,
          })),
        }
      : {}),
  };

  return (
    <article className="page-wrapper py-8 lg:py-12">
      <JsonLd data={articleJsonLd} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Guides", url: `${SITE_URL}${ROUTES.GUIDES}` },
          { name: guide.title, url },
        ])}
      />

      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="font-inter text-[13px] text-ink-3">
          <Link href={ROUTES.GUIDES} className="hover:text-ink hover:underline">
            Guides
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink-2">{guide.title}</span>
        </nav>

        <header className="mt-4">
          <h1 className="font-montserrat text-[28px] font-semibold leading-tight text-ink lg:text-[40px]">
            {guide.title}
          </h1>
          {guide.excerpt && (
            <p className="mt-4 font-inter text-[16px] leading-7 text-ink-2 lg:text-[18px] lg:leading-8">
              {guide.excerpt}
            </p>
          )}
          <p className="mt-4 font-inter text-[13px] text-ink-3">
            {author ? <>By <span className="text-ink-2">{author}</span> · </> : null}
            Updated <time dateTime={guide.updatedAt}>{formatDate(guide.updatedAt)}</time>
          </p>
        </header>

        {guide.coverImageUrl && (
          <div className="relative mt-6 aspect-[16/9] overflow-hidden rounded-2xl bg-photo">
            <Image
              src={guide.coverImageUrl}
              alt={guide.title}
              fill
              priority
              sizes="(min-width:768px) 768px, 100vw"
              className="object-cover"
            />
          </div>
        )}

        {headings.length >= 3 && (
          <nav aria-label="In this guide" className="mt-8 rounded-2xl bg-surface-2 px-5 py-5 lg:px-6">
            <p className="font-montserrat text-[15px] font-semibold text-ink">In this guide</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 font-inter text-[14px] text-ink-2">
              {headings.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className="hover:text-ink hover:underline">
                    {h.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className="mt-8">
          <GuideBody content={guide.body} products={products} />
        </div>

        {guide.faqs?.length ? (
          <div className="mt-12">
            <FaqSection faqs={guide.faqs} />
          </div>
        ) : null}

        <p className="mt-12 border-t border-line-2 pt-6 font-inter text-[14px] text-ink-3">
          Prices change often. The price on each product page is the current one.{" "}
          <Link href={ROUTES.GUIDES} className="font-medium text-ink-2 underline underline-offset-2 hover:text-ink">
            More buying guides
          </Link>
        </p>
      </div>
    </article>
  );
}
