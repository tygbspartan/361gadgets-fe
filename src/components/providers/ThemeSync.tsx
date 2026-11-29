"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { applyTheme, useTheme } from "@/lib/theme";

/* Keeps <html data-theme> in step with the page: the saved choice on store
   pages, always light on /admin (client-side navigation between the two
   doesn't reload the page, so the boot script alone isn't enough). */
export default function ThemeSync() {
  const pathname = usePathname();
  const theme = useTheme();

  useEffect(() => {
    applyTheme(pathname ?? "/", theme);
  }, [pathname, theme]);

  return null;
}
