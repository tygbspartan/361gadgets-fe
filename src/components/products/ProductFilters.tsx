"use client";

import { useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Icon } from "@iconify/react";

interface Brand {
  id: number;
  name: string;
  slug: string;
}

interface Props {
  brands: Brand[];
  minPrice?: number;
  maxPrice?: number;
  onPriceChange: (min?: number, max?: number) => void;
  variant?: "sidebar" | "sheet";
  // Hidden on brand pages, where the brand is already fixed by the route.
  showBrandFilter?: boolean;
}

export default function ProductFilters({
  brands,
  minPrice,
  maxPrice,
  onPriceChange,
  variant = "sidebar",
  showBrandFilter = true,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [priceMin, setPriceMin] = useState(minPrice?.toString() || "");
  const [priceMax, setPriceMax] = useState(maxPrice?.toString() || "");
  const [openSections, setOpenSections] = useState({
    brand: true,
  });

  const toggleSection = (key: keyof typeof openSections) =>
    setOpenSections((s) => ({ ...s, [key]: !s[key] }));

  const handleBrandClick = (slug: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (searchParams.get("brand") === slug) {
      params.delete("brand");
    } else {
      params.set("brand", slug);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handlePriceFilter = () => {
    const min = priceMin ? parseFloat(priceMin) : undefined;
    const max = priceMax ? parseFloat(priceMax) : undefined;
    onPriceChange(min, max);
  };

  const hasActiveFilters =
    searchParams.has("category") ||
    searchParams.has("brand") ||
    !!minPrice ||
    !!maxPrice;

  const clearFilters = () => {
    // Reset price first, then navigate — the final router.push wins, so the URL
    // ends up clean even on collection pages where onPriceChange also navigates.
    onPriceChange(undefined, undefined);
    setPriceMin("");
    setPriceMax("");
    router.push(pathname);
  };

  // Collapsible section header + option list (used by Brand / Skin Type / Skin Concern).
  const section = (
    id: keyof typeof openSections,
    title: string,
    content: React.ReactNode
  ) => (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => toggleSection(id)}
        className="w-full flex items-center justify-between"
      >
        <span className="font-inter font-medium text-[16px] leading-7 text-foreground">
          {title}
        </span>
        <Icon
          icon="mdi:chevron-down"
          width={20}
          height={20}
          className={`text-foreground transition-transform duration-200 ${
            openSections[id] ? "rotate-180" : ""
          }`}
        />
      </button>
      {openSections[id] && content}
    </div>
  );

  const optionClass = (active: boolean) =>
    `w-full text-left font-inter font-normal text-[14px] leading-7 transition-colors ${
      active ? "text-primary" : "text-ink-2 hover:text-primary"
    }`;

  const FiltersHeading = variant === "sheet" ? "p" : "h2";

  return (
    <div className="flex flex-col gap-5">
      {/* Filters heading */}
      <div
        className={`relative flex items-center ${
          variant === "sheet" ? "justify-center" : "justify-between"
        }`}
      >
        <div className="w-fit">
          {/* The mobile sheet repeats the filters, so only the sidebar copy is
              a heading: the page shouldn't have "Filters" twice. */}
          <FiltersHeading className="font-montserrat font-medium text-[18px] leading-7 text-ink text-center">
            Filters
          </FiltersHeading>
          <div className="heading-rule -mx-4 mt-1" />
        </div>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className={`font-inter font-normal text-[12px] leading-none text-primary hover:underline ${
              variant === "sheet" ? "absolute right-0" : ""
            }`}
          >
            Clear All
          </button>
        )}
      </div>

      {/* Price Range */}
      <div className="flex flex-col gap-3">
        <p className="font-inter font-medium text-[16px] leading-7 text-foreground">
          Price Range
        </p>
        <div className="flex items-end gap-2">
          <div className="flex flex-col gap-1.5 flex-1">
            <label className="font-inter font-normal text-[14px] leading-none text-foreground">
              From
            </label>
            <input
              type="number"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              onBlur={handlePriceFilter}
              onKeyDown={(e) => e.key === "Enter" && handlePriceFilter()}
              placeholder="0"
              className="w-full h-9 px-2.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>
          <span className="pb-2 font-inter text-sm text-foreground">-</span>
          <div className="flex flex-col gap-1.5 flex-1">
            <label className="font-inter font-normal text-[14px] leading-none text-foreground">
              To
            </label>
            <input
              type="number"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              onBlur={handlePriceFilter}
              onKeyDown={(e) => e.key === "Enter" && handlePriceFilter()}
              placeholder="0"
              className="w-full h-9 px-2.5 border border-input rounded-md bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            />
          </div>
        </div>
      </div>

      {/* Brands */}
      {showBrandFilter && (
        <>
          <div className="border-t-[0.5px] border-t-[#B1A6A6]" />
          {section(
            "brand",
            "Brand",
            <ul className="flex flex-col">
              {brands.map((brand) => {
                const isActive = searchParams.get("brand") === brand.slug;
                return (
                  <li key={brand.id}>
                    <button
                      onClick={() => handleBrandClick(brand.slug)}
                      className={optionClass(isActive)}
                    >
                      {brand.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
