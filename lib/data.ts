import { getSupabase, supabaseConfigured } from "./supabase";
import { sampleProperties } from "./sample-data";
import type { Property } from "./types";

export function localListings(): Property[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem("ap_local_listings") || "[]"); } catch { return []; }
}
export function saveLocalListing(p: Property) {
  const all = localListings().filter((x) => x.id !== p.id);
  localStorage.setItem("ap_local_listings", JSON.stringify([p, ...all]));
}
export function statusOverrides(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem("ap_status_overrides") || "{}"); } catch { return {}; }
}
export function setStatusOverride(id: string, status: string) {
  const o = statusOverrides(); o[id] = status;
  localStorage.setItem("ap_status_overrides", JSON.stringify(o));
}

function normalize(row: Record<string, unknown>): Property {
  const images = Array.isArray(row.images) ? (row.images as string[]) : [];
  return { ...(row as unknown as Property), images, facilities: Array.isArray(row.facilities) ? (row.facilities as string[]) : [] };
}

/** Public listings: Supabase approved/active; falls back to labeled samples + local submissions. */
export async function fetchProperties(): Promise<{ items: Property[]; usingSample: boolean }> {
  const local = localListings();
  if (supabaseConfigured) {
    try {
      const sb = getSupabase()!;
      const { data, error } = await sb.from("ap_properties").select("*").eq("status", "active").order("created_at", { ascending: false }).limit(200);
      if (!error && data && data.length) {
        const ids = data.map((r) => r.id as string);
        const { data: imgs } = await sb.from("ap_property_images").select("property_id,url,sort_order").in("property_id", ids).order("sort_order");
        const byId = new Map<string, string[]>();
        (imgs ?? []).forEach((i) => { const a = byId.get(i.property_id) ?? []; a.push(i.url); byId.set(i.property_id, a); });
        const now = Date.now();
        const items = data.map((r) => normalize({ ...r, images: byId.get(r.id as string) ?? [] }))
          .filter((p) => !p.expires_at || new Date(p.expires_at).getTime() > now);
        // Featured (not expired) first, then newest.
        const feat = (p: Property) => (p.featured || p.is_featured) && (!p.featured_until || new Date(p.featured_until).getTime() > now);
        items.sort((a, b) => Number(feat(b)) - Number(feat(a)) || b.created_at.localeCompare(a.created_at));
        if (items.length) return { items, usingSample: false };
      }
    } catch { /* fall through to samples */ }
  }
  const o = statusOverrides();
  const samples = sampleProperties.map((p) => ({ ...p, status: (o[p.id] as Property["status"]) ?? p.status })).filter((p) => p.status === "active");
  return { items: [...local.filter((p) => p.status === "active"), ...samples], usingSample: true };
}

export async function fetchProperty(id: string): Promise<Property | null> {
  const { items } = await fetchProperties();
  const found = items.find((p) => p.id === id);
  if (found) return found;
  const local = localListings().find((p) => p.id === id);
  if (local) return local;
  return sampleProperties.find((p) => p.id === id) ?? null;
}

export async function incrementViews(id: string) {
  if (typeof window !== "undefined") {
    const key = `ap_views_${id}`;
    localStorage.setItem(key, String(Number(localStorage.getItem(key) || 0) + 1));
  }
  if (supabaseConfigured && !id.startsWith("sample-") && !id.startsWith("local-")) {
    try { await getSupabase()!.rpc("ap_increment_views", { p_id: id }); } catch { /* ignore */ }
  }
}
export function extraViews(id: string): number {
  if (typeof window === "undefined") return 0;
  return Number(localStorage.getItem(`ap_views_${id}`) || 0);
}
export const fmtPrice = (p: Property, locale: "ps" | "en") => {
  const n = new Intl.NumberFormat(locale === "ps" ? "fa-AF" : "en-US").format(p.price);
  const cur = p.currency === "AFN" ? (locale === "ps" ? "افغانۍ" : "AFN") : "$";
  return p.currency === "USD" ? `$${n}` : `${n} ${cur}`;
};
