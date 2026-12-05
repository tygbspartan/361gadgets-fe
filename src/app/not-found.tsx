import type { Metadata } from "next";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { FlyProvider } from "@/components/providers/FlyProvider";
import { ToastProvider } from "@/components/ui/ToastStack";
import CursorFollower from "@/components/ui/CursorFollower";
import NotFoundBoard from "@/components/layout/NotFoundBoard";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/*
 * Site-wide 404 for unmatched URLs. It renders under the root layout only, so
 * it brings the storefront chrome itself. notFound() on store pages (missing
 * product, category, brand, seller) uses app/(customer)/not-found.tsx instead,
 * inside the store layout.
 */
export default function NotFound() {
  return (
    <ToastProvider>
      <FlyProvider>
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <NotFoundBoard />
          <Footer />
        </div>
        <CursorFollower />
      </FlyProvider>
    </ToastProvider>
  );
}

