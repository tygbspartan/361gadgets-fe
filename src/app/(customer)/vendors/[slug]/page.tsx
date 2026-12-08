import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Icon } from "@iconify/react";
import { SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { getVendorBySlug, vendorName } from "@/lib/server/vendors";
import { AuthorisedBadge, SponsoredTag } from "@/components/productDetailPage/ProductOffers";
import VendorMap, { mapLink } from "@/components/vendors/VendorMap";
import { ROUTES } from "@/constants/routes";

// A seller's page: their shop, map, and everything they sell on 361 Gadgets.
type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
const rs = (v: number | string) => `Rs. ${Number(v).toLocaleString()}`;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SP>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getVendorBySlug(slug);
  if (!data) return { title: "Page not found", robots: { index: false } };
  const name = vendorName(data.vendor);
  const where = data.vendor.shopAddress ? ` in ${data.vendor.shopAddress}` : " in Nepal";
  const title = `${name}: Gadget Shop${where} | 361 Gadgets`;
  const description = `Buy from ${name}${data.vendor.isAuthorized ? ", an authorised seller," : ""} on 361 Gadgets: ${data.offers.total} products, prices compared with other sellers, cash on delivery across Nepal.`;
  const path = `${ROUTES.VENDORS}/${slug}`;
  const filtered = Object.keys(sp).some((k) => sp[k] !== undefined && sp[k] !== "");
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website" },
    robots: filtered ? { index: false, follow: true } : undefined,
  };
}

export default async function VendorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SP>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const q = str(sp.q)?.trim() || "";
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const data = await getVendorBySlug(slug, { q, page });
  if (!data) notFound();

  const { vendor, offers } = data;
  // Wrong letter case (e.g. /vendors/Patan-Tech-Store): send to the exact address.
  if (vendor.vendorSlug !== slug) {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (page > 1) qs.set("page", String(page));
    permanentRedirect(`${ROUTES.VENDORS}/${vendor.vendorSlug}${qs.size ? `?${qs}` : ""}`);
  }
  const name = vendorName(vendor);
  const path = `${ROUTES.VENDORS}/${slug}`;
  const href = (n: number) => {
    const qs = new URLSearchParams();
    if (q) qs.set("q", q);
    if (n > 1) qs.set("page", String(n));
    const s = qs.toString();
    return s ? `${path}?${s}` : path;
  };

  return (
    <div className="page-wrapper">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Store",
          name,
          url: `${SITE_URL}${path}`,
          ...(vendor.logoUrl ? { image: vendor.logoUrl } : {}),
          ...(vendor.phone ? { telephone: vendor.phone } : {}),
          ...(vendor.shopAddress
            ? { address: { "@type": "PostalAddress", streetAddress: vendor.shopAddress, addressCountry: "NP" } }
            : {}),
          ...(vendor.mapUrl ? { hasMap: vendor.mapUrl } : {}),
        }}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Sellers", url: `${SITE_URL}${ROUTES.VENDORS}` },
          { name, url: `${SITE_URL}${path}` },
        ])}
      />

      <nav aria-label="Breadcrumb" className="font-inter text-[13px] text-ink-3">
        <Link href={ROUTES.VENDORS} className="hover:text-ink hover:underline">Sellers</Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink-2">{name}</span>
      </nav>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_minmax(0,420px)] lg:gap-10">
        <header className="flex items-start gap-4">
          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-photo lg:h-24 lg:w-24">
            {vendor.logoUrl ? (
              <Image src={vendor.logoUrl} alt={`${name} logo`} fill sizes="96px" className="object-contain p-1.5" />
            ) : (
              <span className="font-montserrat text-[28px] font-bold text-[#555555]">{name.charAt(0)}</span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-montserrat text-[22px] font-semibold leading-tight text-ink lg:text-[28px]">{name}</h1>
              {vendor.isAuthorized && <AuthorisedBadge />}
            </div>
            <ul className="mt-3 space-y-1.5 font-inter text-[14px] text-ink-2">
              {vendor.shopAddress && (
                <li className="flex items-start gap-1.5">
                  <Icon icon="mdi:map-marker-outline" width={17} height={17} className="mt-0.5 shrink-0" />
                  <a href={mapLink(vendor.mapUrl, vendor.shopAddress, name)} target="_blank" rel="noopener noreferrer" className="hover:text-ink hover:underline">
                    {vendor.shopAddress}
                  </a>
                </li>
              )}
              {vendor.phone && (
                <li className="flex items-center gap-1.5">
                  <Icon icon="mdi:phone-outline" width={17} height={17} className="shrink-0" />
                  <span className="select-all">{vendor.phone}</span>
                </li>
              )}
              <li className="flex items-center gap-1.5 text-ink-3">
                <Icon icon="mdi:package-variant-closed" width={17} height={17} className="shrink-0" />
                {offers.total} product{offers.total === 1 ? "" : "s"} on 361 Gadgets
              </li>
            </ul>
            <p className="mt-3 max-w-xl font-inter text-[13px] leading-5 text-ink-3">
              You pay 361 Gadgets and we deliver. Returns and warranty are handled by {name}.
            </p>
          </div>
        </header>

        <VendorMap mapUrl={vendor.mapUrl} address={vendor.shopAddress} name={name} />
      </div>

      <section aria-labelledby="vendor-products" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="vendor-products" className="font-montserrat text-[18px] font-semibold text-ink lg:text-[22px]">
            Products from {name}
          </h2>
          <form action={path} className="flex gap-2">
            <label htmlFor="vendor-product-search" className="sr-only">Search this seller&apos;s products</label>
            <input
              id="vendor-product-search"
              name="q"
              defaultValue={q}
              placeholder="Search products"
              className="h-9 w-52 rounded-full border border-line-2 bg-surface px-4 font-inter text-[13px] text-ink placeholder:text-ink-4 outline-none focus:border-ink"
            />
            <button type="submit" className="btn-accent h-9 rounded-full px-4 font-inter text-[12px] font-semibold uppercase tracking-wide">
              Search
            </button>
          </form>
        </div>

        {offers.items.length === 0 ? (
          <p className="mt-8 text-center font-inter text-ink-3">{q ? "No products match." : "No products right now."}</p>
        ) : (
          <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {offers.items.map((o) => {
              const img = o.product.images[0];
              const oos = o.stockQuantity <= 0;
              const was = o.originalPrice != null && Number(o.originalPrice) > Number(o.price) ? o.originalPrice : null;
              return (
                <li key={o.id}>
                  <Link
                    href={`${ROUTES.PRODUCT}/${o.product.slug}#offers-heading`}
                    className="surface-card hover-lift flex h-full flex-col gap-2 rounded-2xl p-3 lg:p-4"
                  >
                    <div className="relative aspect-square overflow-hidden rounded-xl bg-photo">
                      {img ? (
                        <Image src={img.imageUrl} alt={img.altText ?? o.product.name} fill sizes="(min-width:1024px) 22vw, 45vw" className="object-cover" />
                      ) : null}
                      {oos && (
                        <span className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-inter text-[10px] font-semibold uppercase text-white">
                          Out of stock
                        </span>
                      )}
                    </div>
                    {o.product.brand && (
                      <span className="font-inter text-[10px] font-medium uppercase tracking-[0.12em] text-ink-3">{o.product.brand.name}</span>
                    )}
                    <span className="line-clamp-2 font-montserrat text-[13px] font-medium leading-snug text-ink lg:text-[15px]">{o.product.name}</span>
                    <span className="mt-auto flex flex-wrap items-baseline gap-x-1.5">
                      <span className="font-montserrat text-[14px] font-bold text-ink lg:text-[16px]">{rs(o.price)}</span>
                      {was && <span className="font-inter text-[11px] text-ink-3 line-through"><span className="sr-only">Was </span>{rs(was)}</span>}
                    </span>
                    {o.sponsored && <SponsoredTag />}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {offers.totalPages > 1 && (
          <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 font-inter text-[14px]">
            {offers.page > 1 && <Link href={href(offers.page - 1)} className="underline underline-offset-4">Previous</Link>}
            <span className="text-ink-3">Page {offers.page} of {offers.totalPages}</span>
            {offers.page < offers.totalPages && <Link href={href(offers.page + 1)} className="underline underline-offset-4">Next</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
