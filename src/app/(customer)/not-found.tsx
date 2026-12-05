import type { Metadata } from "next";
import NotFoundBoard from "@/components/layout/NotFoundBoard";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/*
 * 404 for notFound() on store pages (missing product, category, brand or
 * seller). It renders inside the store layout, which already has the navbar
 * and footer, so it shows only the board.
 */
export default function CustomerNotFound() {
  return <NotFoundBoard inStoreLayout />;
}
