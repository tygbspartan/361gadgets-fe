import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False on the server and during hydration, true straight after. For UI that
 * depends on browser-only state (wishlist, compare list, guest cart saved in
 * localStorage): render the server's version first so hydration matches, then
 * the real state. Unlike a mounted flag set in useEffect, this needs no extra
 * state per component.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
