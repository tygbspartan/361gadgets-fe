import { Icon } from "@iconify/react";

/*
 * A vendor's shop on an embedded Google map (no API key needed), plus a link
 * that opens their own Google Maps link. The map is centred on coordinates
 * found in the link when there are any, otherwise on the shop address.
 */

/**
 * What to put on the embedded map, from the vendor's Google Maps link:
 *   1. the place's own coordinates ("!3d<lat>!4d<lng>" in place links), which
 *      is where the pin is; NOT the "@lat,lng" in the same link, which is only
 *      where the map view was centred when the link was copied;
 *   2. a search term in the link (?q= / ?query= / ?ll=);
 *   3. the place name in /maps/place/<name>/;
 *   4. the "@lat,lng" view centre;
 *   5. the shop address.
 */
export function mapQuery(mapUrl: string | null, address: string | null, name: string): string {
  if (mapUrl) {
    const pin = mapUrl.match(/!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/);
    if (pin) return `${pin[1]},${pin[2]}`;
    try {
      const u = new URL(mapUrl);
      const q = u.searchParams.get("q") || u.searchParams.get("query") || u.searchParams.get("ll");
      if (q) return q;
      const place = u.pathname.match(/\/maps\/place\/([^/]+)/);
      if (place) return decodeURIComponent(place[1].replace(/\+/g, " "));
    } catch {
      // Not a parsable URL: try the view centre, then the address.
    }
    const at = mapUrl.match(/@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/);
    if (at) return `${at[1]},${at[2]}`;
  }
  return address ? `${address}, Nepal` : `${name}, Nepal`;
}

export function mapLink(mapUrl: string | null, address: string | null, name: string): string {
  return mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery(null, address, name))}`;
}

export default function VendorMap({
  mapUrl,
  address,
  name,
  className = "",
  mapClassName = "h-64 lg:h-80",
}: {
  mapUrl: string | null;
  address: string | null;
  name: string;
  className?: string;
  /** The map's height (the link bar sits below it). */
  mapClassName?: string;
}) {
  if (!mapUrl && !address) return null;
  const q = mapQuery(mapUrl, address, name);
  return (
    <div className={`overflow-hidden rounded-2xl border border-line ${className}`}>
      <iframe
        title={`Map showing ${name}`}
        src={`https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`}
        className={`block w-full ${mapClassName}`}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <a
        href={mapLink(mapUrl, address, name)}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1.5 border-t border-line bg-surface px-4 py-2.5 font-inter text-[13px] font-semibold text-ink hover:bg-surface-2"
      >
        <Icon icon="mdi:map-marker-outline" width={16} height={16} />
        Open in Google Maps
      </a>
    </div>
  );
}
