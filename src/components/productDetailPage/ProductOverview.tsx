import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import type { Product } from "@/types/product.types";
import { PdpHeading } from "./shared";

/*
 * "Product overview" on the product page, below the gallery and beside the
 * Specifications table, styled like it: brand, product type, country of
 * origin and description as rows, the name shaded on the left.
 */
export default function ProductOverview({ product }: { product: Product }) {
  const rows: { key: string; value: React.ReactNode }[] = [];
  if (product.brand) {
    rows.push({
      key: "Brand",
      value: product.brand.slug ? (
        <Link href={`${ROUTES.BRAND}/${product.brand.slug}`} className="underline-offset-4 hover:underline">
          {product.brand.name}
        </Link>
      ) : (
        product.brand.name
      ),
    });
  }
  if (product.category) {
    rows.push({
      key: "Product type",
      value: product.category.slug ? (
        <Link href={`${ROUTES.CATEGORY}/${product.category.slug}`} className="underline-offset-4 hover:underline">
          {product.category.name}
        </Link>
      ) : (
        product.category.name
      ),
    });
  }
  if (product.countryOfOrigin) rows.push({ key: "Country of origin", value: product.countryOfOrigin });
  const description = product.longDescription?.trim();
  if (description) {
    rows.push({ key: "Description", value: <span className="whitespace-pre-line">{description}</span> });
  }
  if (rows.length === 0) return null;

  return (
    <div>
      <PdpHeading>Product overview</PdpHeading>
      <div className="max-w-4xl overflow-hidden rounded-xl border border-line">
        <dl className="divide-y divide-line">
          {rows.map((row) => (
            <div
              key={row.key}
              className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:grid-cols-[14rem_minmax(0,1fr)]"
            >
              <dt className="bg-surface-2 px-3.5 py-3 font-inter text-[13px] font-medium leading-5 text-ink sm:px-5 lg:text-[14px]">
                {row.key}
              </dt>
              <dd className="px-3.5 py-3 font-inter text-[13px] leading-5 text-ink break-words sm:px-5 lg:text-[14px]">
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
