import ProductSort from "@/components/products/ProductSort";

/**
 * The title row of a product listing (/products, category and brand pages):
 * the page's only H1. Centred and uppercase on mobile; on desktop it's
 * left-aligned with Sort beside it. (Mobile Sort sits next to the Filter
 * button instead.)
 */
export default function ListingTitle({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center lg:justify-between lg:mb-5">
      <div className="w-fit">
        <h1 className="font-montserrat font-semibold uppercase tracking-[0.04em] text-[18px] sm:text-[20px] text-center leading-none text-ink lg:font-medium lg:normal-case lg:tracking-normal lg:text-[24px] lg:text-left">
          {title}
        </h1>
        <div className="heading-rule -mx-5 mt-2 lg:-mx-4 lg:mt-1.5" />
      </div>
      <div className="hidden lg:block">
        <ProductSort />
      </div>
    </div>
  );
}
