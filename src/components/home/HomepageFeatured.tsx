"use client";

import Image from "next/image";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { Product } from "@/types/product.types";
import { ROUTES } from "@/constants/routes";

function FeaturedCard({ product, index }: { product: Product; index: number }) {
  const isImageLeft = index % 2 === 0;

  const primaryImg =
    product.images?.find((i) => i.isPrimary)?.imageUrl ??
    product.images?.[0]?.imageUrl;

  const ImageBlock = (
    <div className="relative order-2 lg:order-0 w-full lg:w-1/2 aspect-square md:aspect-auto md:h-150 lg:h-full overflow-hidden">
      {primaryImg ? (
        <Image
          src={primaryImg}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gray-100" />
      )}
    </div>
  );

  const DetailsBlock = (
    // Phones and tablets: "contents" dissolves this box so its two parts join
    // the card's column and can be ordered around the image: title, image,
    // then name + description. Desktop: a normal half-width column.
    <div className="contents lg:relative lg:flex lg:h-full lg:w-1/2 lg:flex-col lg:px-12 lg:py-0">
      {/* OUR BEST SELLER: above the image on phones/tablets, centred in the
          column on desktop. */}
      <div className="order-1 lg:order-0 lg:absolute lg:inset-0 flex items-center justify-center pointer-events-none px-6 lg:px-0 mt-16 mb-8 md:mt-24 md:mb-12 lg:mt-0 lg:mb-0">
        <p className="font-inter font-normal text-[27.92px] lg:text-[40px] leading-none text-foreground text-center">
          OUR BEST SELLER
        </p>
      </div>

      {/* Bottom row sits above the absolute title */}
      <div className="order-3 lg:order-0 px-6 pt-6 pb-10 md:pt-8 lg:px-0 lg:pt-0 lg:mt-auto lg:pb-12.5 flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 lg:gap-6 xl:gap-25 relative z-10">
        {/* Bottom-left: name + description */}
        <div className="min-w-0 flex-1">
          <p className="font-montserrat font-normal text-[16px] md:text-[20px] lg:text-[22px] xl:text-[24px] leading-tight tracking-wide uppercase text-foreground pb-2 border-b border-(--hairline-strong)">
            {product.name}
          </p>
          <p className="mt-3 font-inter font-normal text-[12px] md:text-[14px] lg:text-[16px] leading-[16.75px] lg:leading-6 tracking-[0.02em] text-gray-600 line-clamp-4">
            {product.longDescription ?? ""}
          </p>
        </div>

        {/* Bottom-right: SHOP PRODUCT + arrow */}
        <Link
          href={`${ROUTES.PRODUCT}/${product.slug}`}
          className="group/cta shrink-0 flex items-center gap-2 transition-colors"
        >
          <span className="font-inter font-medium text-[12px] md:text-[14px] lg:text-[16px] leading-none uppercase text-foreground transition-colors group-hover/cta:text-primary">
            SHOP PRODUCT
          </span>
          <span className="rotate-90 inline-flex transition-transform duration-300 group-hover/cta:translate-x-1">
            <Icon
              icon="solar:arrow-up-outline"
              width={17}
              height={17}
              className="text-foreground transition-colors group-hover/cta:text-primary"
            />
          </span>
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row w-full h-auto lg:h-180">
      {isImageLeft ? (
        <>{ImageBlock}{DetailsBlock}</>
      ) : (
        <>{DetailsBlock}{ImageBlock}</>
      )}
    </div>
  );
}

/* Products marked "homepage feature" by the superadmin. Data comes from the
   server (getHomeData). */
export default function HomepageFeatured({ products }: { products: Product[] }) {
  if (products.length === 0) return null;

  return (
    <div className="w-full bg-gray-50">
      {products.map((product, index) => (
        <FeaturedCard key={product.id} product={product} index={index} />
      ))}
    </div>
  );
}
