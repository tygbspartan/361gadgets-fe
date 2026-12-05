import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { publicPage } from "@/lib/seo/metadata";
import { SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { getPublishedGuides } from "@/lib/server/guides";
import { ROUTES } from "@/constants/routes";

// Built on the server; refreshed hourly or when a guide is saved.
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const meta = publicPage({
    title: "Buying Guides: Earbuds, Power Banks & Gaming Gear in Nepal | 361 Gadgets",
    absoluteTitle: true,
    description:
      "Honest buying guides for gadgets in Nepal: which earbuds, power banks, chargers and gaming gear to buy for your budget, and how to spot fakes.",
    path: ROUTES.GUIDES,
  });
  // Kept out of the index until the first guide is published.
  const empty = (await getPublishedGuides()).length === 0;
  return empty ? { ...meta, robots: { index: false, follow: true } } : meta;
}

const formatDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

export default async function GuidesPage() {
  const guides = await getPublishedGuides();
  const url = `${SITE_URL}${ROUTES.GUIDES}`;

  return (
    <div className="page-wrapper py-8 lg:py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Buying guides — 361 Gadgets",
          url,
          mainEntity: {
            "@type": "ItemList",
            itemListElement: guides.map((g, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: `${url}/${g.slug}`,
              name: g.title,
            })),
          },
        }}
      />
      <JsonLd data={buildBreadcrumbJsonLd([{ name: "Home", url: SITE_URL }, { name: "Guides", url }])} />

      <header className="max-w-2xl">
        <h1 className="font-montserrat text-[26px] font-semibold leading-tight text-ink lg:text-[36px]">
          Buying guides
        </h1>
        <p className="mt-3 font-inter text-[15px] leading-7 text-ink-2 lg:text-[16px]">
          Which gadget to buy for your budget, what the specs actually mean, and how to make sure
          what you get is genuine.
        </p>
      </header>

      {guides.length === 0 ? (
        <p className="mt-10 font-inter text-[15px] text-ink-3">New guides are on the way. Check back soon.</p>
      ) : (
        <ul className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-10 lg:grid-cols-3">
          {guides.map((g) => (
            <li key={g.id}>
              <Link
                href={`${ROUTES.GUIDES}/${g.slug}`}
                className="group surface-card block h-full overflow-hidden rounded-2xl"
              >
                <div className="relative aspect-[16/9] bg-photo">
                  {g.coverImageUrl && (
                    <Image
                      src={g.coverImageUrl}
                      alt=""
                      fill
                      sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-5">
                  <h2 className="font-montserrat text-[17px] font-semibold leading-snug text-ink group-hover:text-primary lg:text-[19px]">
                    {g.title}
                  </h2>
                  {g.excerpt && (
                    <p className="mt-2 line-clamp-3 font-inter text-[14px] leading-6 text-ink-2">{g.excerpt}</p>
                  )}
                  <p className="mt-3 font-inter text-[12px] text-ink-3">
                    Updated {formatDate(g.updatedAt)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
