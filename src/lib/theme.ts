"use client";

import { useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY as KEY } from "./themeBoot";

/*
 * Store dark mode. The shopper's choice is kept in localStorage and applied as
 * <html data-theme="dark">, which switches the palette in globals.css. Admin
 * and vendor pages (/admin) always stay light, whatever the choice. The
 * pre-paint script lives in themeBoot.ts so the server layout can import it.
 */
export type Theme = "light" | "dark";

const EVENT = "361-theme-change";

export const isStorePath = (path: string) => !path.startsWith("/admin");

function readPreference(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/** Sets <html data-theme> for the current page from the saved choice. */
export function applyTheme(path: string, theme: Theme = readPreference()) {
  const root = document.documentElement;
  if (theme === "dark" && isStorePath(path)) root.setAttribute("data-theme", "dark");
  else root.removeAttribute("data-theme");
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Private mode or blocked storage: the switch still works for this page.
  }
  applyTheme(window.location.pathname, theme);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The shopper's saved choice ("light" on the server and before hydration). */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readPreference, () => "light");
}
