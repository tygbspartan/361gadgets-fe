import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { publicPage } from "@/lib/seo/metadata";
import { SITE_URL, buildBreadcrumbJsonLd } from "@/lib/seo/jsonld";
import JsonLd from "@/components/seo/JsonLd";
import { getVendors, vendorName } from "@/lib/server/vendors";
import { AuthorisedBadge } from "@/components/productDetailPage/ProductOffers";
import { ROUTES } from "@/constants/routes";
import BecomeSellerBanner from "@/components/sellers/BecomeSellerBanner";

// Directory of sellers on 361 Gadgets. Filters and pages come from the URL.
type SP = Record<string, string | string[] | undefined>;
const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

export const metadata: Metadata = publicPage({
  title: "Gadget Sellers in Nepal | 361 Gadgets",
  absoluteTitle: true,
  description:
    "Compare gadget sellers across Nepal on 361 Gadgets: authorised dealers and local shops, their addresses, maps and the best prices they offer.",
  path: ROUTES.VENDORS,
});

export default async function VendorsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = str(sp.q)?.trim() || "";
  const authorized = str(sp.authorized) === "true";
  const page = Math.max(1, Number(str(sp.page)) || 1);
  const { items: vendors, totalPages, total } = await getVendors({ q, authorized, page });

  const href = (o: { q?: string; authorized?: boolean; page?: number }) => {
    const qs = new URLSearchParams();
    if (o.q) qs.set("q", o.q);
    if (o.authorized) qs.set("authorized", "true");
    if (o.page && o.page > 1) qs.set("page", String(o.page));
    const s = qs.toString();
    return s ? `${ROUTES.VENDORS}?${s}` : ROUTES.VENDORS;
  };

  return (
    <div className="page-wrapper">
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", url: SITE_URL },
          { name: "Sellers", url: `${SITE_URL}${ROUTES.VENDORS}` },
        ])}
      />

      <div className="flex justify-center">
        <div className="w-fit">
          <h1 className="text-center font-montserrat text-[22px] font-semibold leading-tight text-ink lg:text-[28px]">
            Sellers
          </h1>
          <div className="heading-rule -mx-5 mt-2" />
        </div>
      </div>
      <p className="mx-auto mt-4 max-w-2xl text-center font-inter text-[14px] leading-6 text-ink-2 lg:text-[15px]">
        The shops selling on 361 Gadgets. Every product page compares their prices, so you can buy from whichever
        seller you like, with cash on delivery across Nepal.
      </p>

      <form action={ROUTES.VENDORS} className="mx-auto mt-6 flex max-w-xl flex-wrap items-center justify-center gap-2">
        <label htmlFor="vendor-search" className="sr-only">Search sellers</label>
        <input
          id="vendor-search"
          name="q"
          defaultValue={q}
          placeholder="Search by shop name or area"
          className="h-10 min-w-0 flex-1 rounded-full border border-line-2 bg-surface px-4 font-inter text-[14px] text-ink placeholder:text-ink-4 outline-none focus:border-ink"
        />
        {authorized && <input type="hidden" name="authorized" value="true" />}
        <button type="submit" className="btn-accent h-10 rounded-full px-5 font-inter text-[13px] font-semibold uppercase tracking-wide">
          Search
        </button>
      </form>
      <div className="mt-3 flex justify-center gap-2 font-inter text-[13px]">
        <Link
          href={href({ q })}
          className={`rounded-full border px-3 py-1 ${!authorized ? "border-ink bg-ink text-on-ink" : "border-line-2 text-ink-2 hover:border-ink"}`}
        >
          All sellers
        </Link>
        <Link
          href={href({ q, authorized: true })}
          className={`rounded-full border px-3 py-1 ${authorized ? "border-ink bg-ink text-on-ink" : "border-line-2 text-ink-2 hover:border-ink"}`}
        >
          Authorised only
        </Link>
      </div>

      {vendors.length === 0 ? (
        <p className="mt-12 text-center font-inter text-ink-3">
          {q || authorized ? "No sellers match. Try another search." : "Sellers will appear here soon."}
        </p>
      ) : (
        <>
          <p className="mt-6 text-center font-inter text-[13px] text-ink-3">
            {total} seller{total === 1 ? "" : "s"}
          </p>
          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((v) => (
              <li key={v.id}>
                <Link
                  href={`${ROUTES.VENDORS}/${v.vendorSlug}`}
                  className="surface-card hover-lift flex h-full items-start gap-4 rounded-2xl p-4 lg:p-5"
                >
                  <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-photo">
                    {v.logoUrl ? (
                      <Image src={v.logoUrl} alt="" fill sizes="56px" className="object-contain p-1" />
                    ) : (
                      <span className="font-montserrat text-[20px] font-bold text-[#555555]">{vendorName(v).charAt(0)}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-montserrat text-[15px] font-semibold text-ink">{vendorName(v)}</span>
                      {v.isAuthorized && <AuthorisedBadge />}
                    </div>
                    {v.shopAddress && (
                      <p className="mt-1 flex items-start gap-1 font-inter text-[13px] text-ink-2">
                        <Icon icon="mdi:map-marker-outline" width={15} height={15} className="mt-0.5 shrink-0" />
                        {v.shopAddress}
                      </p>
                    )}
                    <p className="mt-1.5 font-inter text-[12px] text-ink-3">
                      {v.offerCount ?? 0} product{v.offerCount === 1 ? "" : "s"}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-3 font-inter text-[14px]">
              {page > 1 && <Link href={href({ q, authorized, page: page - 1 })} className="underline underline-offset-4">Previous</Link>}
              <span className="text-ink-3">Page {page} of {totalPages}</span>
              {page < totalPages && <Link href={href({ q, authorized, page: page + 1 })} className="underline underline-offset-4">Next</Link>}
            </nav>
          )}
        </>
      )}

      <BecomeSellerBanner className="mt-12" />
    </div>
  );
}
