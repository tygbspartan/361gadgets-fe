/* Shared by the root layout (server) and lib/theme.ts (client). */
export const THEME_STORAGE_KEY = "361-theme";

/** Runs in <head> before the page paints, so a dark page never flashes white.
 *  Admin and vendor pages (/admin) always stay light. */
export const THEME_BOOT_SCRIPT = `(function(){try{if(localStorage.getItem("${THEME_STORAGE_KEY}")==="dark"&&!location.pathname.startsWith("/admin"))document.documentElement.setAttribute("data-theme","dark")}catch(e){}})();`;
