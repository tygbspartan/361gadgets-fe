import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Icon } from "@iconify/react";
import { SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { getVendorBySlug, vendorName, type VendorOfferItem } from "@/lib/server/vendors";
import { AuthorisedBadge } from "@/components/productDetailPage/ProductOffers";
import ProductGridCard from "@/components/products/ProductGridCard";
import type { Product } from "@/types/product.types";
import VendorMap, { mapLink } from "@/components/vendors/VendorMap";
import { ROUTES } from "@/constants/routes";

// A seller's page: their shop, map, and everything they sell on 361 Gadgets.
type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

// One of this seller's offers as the product a card shows: their price and
// stock, and their offer as the one Add to cart buys (cheapestOfferId is what
// the cart sends).
function offerAsProduct(o: VendorOfferItem): Product {
  const p = o.product;
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: Number(o.price),
    originalPrice: o.originalPrice != null ? Number(o.originalPrice) : null,
    stockQuantity: o.stockQuantity,
    lowStockThreshold: 0,
    cheapestOfferId: o.id,
    offerCount: 1,
    brand: p.brand ? ({ name: p.brand.name, slug: p.brand.slug } as Product["brand"]) : undefined,
    images: p.images.map((img, i) => ({ id: i, imageUrl: img.imageUrl, altText: img.altText, isPrimary: i === 0, displayOrder: i })),
    // Colours with this seller's stock of each, for the card's colour dots.
    colors: (p.colors ?? []).map((c, i) => ({
      ...c,
      sku: null,
      displayOrder: i,
      stockQuantity: o.colorStocks?.find((s) => s.colorId === c.id)?.stockQuantity ?? 0,
    })),
  } as Product;
}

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

      {/* Vendor details in a box: a 1px border fading from ink on the left to
          nothing on the right (top to bottom on phones), filled with a gradient from soft black (#2b2b2b,
          not pure black) to white. The text sits on the dark side, so it's
          light; a small map sits on the light side. */}
      <div className="mt-4 rounded-2xl bg-linear-to-b from-ink to-transparent p-px md:bg-linear-to-r">
        <header className="vendor-hero flex flex-col gap-5 rounded-[15px] p-5 md:flex-row md:items-center md:justify-between lg:p-6">
          <div className="flex min-w-0 items-start gap-4">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-photo lg:h-24 lg:w-24">
              {vendor.logoUrl ? (
                <Image src={vendor.logoUrl} alt={`${name} logo`} fill sizes="96px" className="object-contain p-1.5" />
              ) : (
                <span className="font-montserrat text-[28px] font-bold text-[#555555]">{name.charAt(0)}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-montserrat text-[22px] font-semibold leading-tight text-white lg:text-[28px]">{name}</h1>
                {vendor.isAuthorized && <AuthorisedBadge />}
              </div>
              <ul className="mt-3 space-y-1.5 font-inter text-[14px] text-white/85">
                {vendor.shopAddress && (
                  <li className="flex items-start gap-1.5">
                    <Icon icon="mdi:map-marker-outline" width={17} height={17} className="mt-0.5 shrink-0" />
                    <a href={mapLink(vendor.mapUrl, vendor.shopAddress, name)} target="_blank" rel="noopener noreferrer" className="hover:text-white hover:underline">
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
                <li className="flex items-center gap-1.5 text-white/70">
                  <Icon icon="mdi:package-variant-closed" width={17} height={17} className="shrink-0" />
                  {offers.total} product{offers.total === 1 ? "" : "s"} on 361 Gadgets
                </li>
              </ul>
              <p className="mt-3 max-w-md font-inter text-[13px] leading-5 text-white/70">
                You pay 361 Gadgets and we deliver. Returns and warranty are handled by {name}.
              </p>
            </div>
          </div>

          <VendorMap
            mapUrl={vendor.mapUrl}
            address={vendor.shopAddress}
            name={name}
            className="w-full shrink-0 bg-surface shadow-(--elev-1) md:w-72 lg:w-80"
            mapClassName="h-36 lg:h-40"
          />
        </header>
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
          // The same card and grid as the homepage's full-width rows; 30 a page
          // fills whole rows at 2, 3, 5 and 6 columns.
          <div className="mt-5 home-product-grid">
            {offers.items.map((o) => (
              <ProductGridCard key={o.id} product={offerAsProduct(o)} />
            ))}
          </div>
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
