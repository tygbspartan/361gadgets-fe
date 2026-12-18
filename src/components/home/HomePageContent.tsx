import type { HomeData } from "@/lib/server/catalog";
import HeroSection from "@/components/home/HeroSection";
// Brand marquee is off for now (see below).
// import BrandsCarousel from "@/components/home/BrandCarousel";
import NewArrivals from "@/components/home/NewArrivals";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import SpecialOffers from "@/components/home/SpecialOffers";
import ShopByCategory from "@/components/home/ShopByCategory";
import HomepageFeatured from "@/components/home/HomepageFeatured";
import AboutSection from "@/components/home/AboutSection";
import ShopByBrand from "@/components/home/ShopByBrand";

/*
 * Server component: the sections receive their data from the page (fetched on
 * the server), so the whole homepage arrives rendered in the HTML. Only the
 * interactive pieces inside (product cards, brand marquee, hero animation) are
 * client components.
 */
export default function HomePageContent({ data }: { data: HomeData }) {
  return (
    <div>
      {/* Hero — full width, pull up to cancel Navbar's mb-12.5 */}
      <div className="-mt-12.5">
        <HeroSection />
      </div>

      {/* Brand marquee: off for now. To bring it back, uncomment this and its
          import above, and BrandStripSkeleton in HomeSkeleton.
      <BrandsCarousel /> */}

      {/* Best Sellers. Full rows (see .home-grid-rows). Rides up over the hero
          on a rounded top edge with an upward shadow, as the brand strip did,
          so it reads as a separate sheet; the hero adds --hero-overlap back to
          its own height to compensate. */}
      <div className="relative z-10 -mt-(--hero-overlap) rounded-t-[28px] border-t border-(--hairline) bg-background pt-9 lg:pt-11 shadow-[0_-10px_30px_-14px_rgb(0_0_0/0.18)]">
        <div className="page-wrapper">
          <FeaturedProducts products={data.bestSellers} />
        </div>
      </div>

      {/* Special Offers — 70px below best sellers */}
      <div className="page-wrapper mt-17.5">
        <SpecialOffers products={data.specialOffers} />
      </div>

      {/* Homepage Featured ("Our best seller" card) — 70px below special offers, like every other section */}
      <div className="mt-17.5">
        <HomepageFeatured products={data.spotlight} />
      </div>

      {/* Shop by Brand — featured brands, 70px below the featured card */}
      <div className="page-wrapper mt-17.5">
        <ShopByBrand brands={data.featuredBrands} />
      </div>

      {/* New Arrivals — 70px below Shop by Brand. Full rows */}
      <div className="page-wrapper mt-17.5">
        <NewArrivals products={data.newArrivals} />
      </div>

      {/* About us — who we are, 70px below new arrivals */}
      <div className="page-wrapper mt-17.5">
        <AboutSection />
      </div>

      {/* Shop by Category — last, 70px below about us */}
      <div className="page-wrapper mt-17.5">
        <ShopByCategory categories={data.categoryTiles} />
      </div>
    </div>
  );
}
