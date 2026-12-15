"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { coordsOf } from "@/lib/platform";
import { fmtPrice } from "@/lib/data";
import type { Locale, Property } from "@/lib/types";

/** Leaflet/OpenStreetMap (free, no API key). Pins use divIcons (no image assets). */
export function MapView({ locale, items, height = 420, onPick, pickCoords }: {
  locale: Locale; items: Property[]; height?: number;
  onPick?: (lat: number, lng: number) => void; pickCoords?: [number, number] | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<unknown>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !ref.current) return;
      if (mapRef.current) { (mapRef.current as { remove: () => void }).remove(); mapRef.current = null; }
      const center: [number, number] = pickCoords ?? (items.length ? coordsOf(items[0]) : [34.53, 69.17]);
      const map = L.map(ref.current, { scrollWheelZoom: false }).setView(center, items.length === 1 || pickCoords ? 13 : 6);
      mapRef.current = map;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
      }).addTo(map);
      const pin = (label: string, color: string) => L.divIcon({
        className: "", iconSize: [30, 30], iconAnchor: [15, 30],
        html: `<div style="background:${color};color:#fff;border:2px solid #fff;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:28px;height:28px;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.35)"><span style="transform:rotate(45deg);font-size:13px;font-weight:800">${label}</span></div>`,
      });
      const bounds: [number, number][] = [];
      for (const p of items) {
        const c = coordsOf(p); bounds.push(c);
        const title = locale === "ps" ? p.title_ps || p.title_en : p.title_en || p.title_ps;
        L.marker(c, { icon: pin(p.listing_type === "rent" ? "ک" : "خ", p.listing_type === "rent" ? "#059669" : "#1d4ed8") })
          .addTo(map)
          .bindPopup(`<div dir="${locale === "ps" ? "rtl" : "ltr"}" style="font-family:inherit;min-width:160px">
            ${p.images[0] ? `<img src="${p.images[0]}" style="width:100%;height:90px;object-fit:cover;border-radius:10px"/>` : ""}
            <b>${title}</b><br/><span style="color:#1d4ed8;font-weight:800">${fmtPrice(p, locale)}</span><br/>
            <a href="/${locale}/properties/${p.id}" style="font-weight:800">${locale === "ps" ? "وګوره ←" : "View →"}</a></div>`);
      }
      if (pickCoords) L.marker(pickCoords, { icon: pin("📍", "#f59e0b") }).addTo(map);
      if (bounds.length > 1 && !pickCoords) map.fitBounds(bounds, { padding: [30, 30] });
      if (onPick) map.on("click", (e: { latlng: { lat: number; lng: number } }) => onPick(e.latlng.lat, e.latlng.lng));
      setTimeout(() => map.invalidateSize(), 200);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.map((p) => p.id).join(","), locale, pickCoords?.join(",")]);
  return <div ref={ref} style={{ height }} className="z-0 w-full overflow-hidden rounded-3xl ring-1 ring-slate-200" aria-label="Map" />;
}
