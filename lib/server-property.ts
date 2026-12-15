import { sampleProperties } from "./sample-data";
import type { Property } from "./types";

/** Server-side property lookup for metadata/OG/JSON-LD (REST, no client session). */
export async function fetchPropertyServer(id: string): Promise<Property | null> {
  const sample = sampleProperties.find((p) => p.id === id);
  if (sample) return sample;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    const res = await fetch(`${url}/rest/v1/ap_properties?id=eq.${id}&select=*`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 300 },
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Record<string, unknown>[];
    if (!rows.length) return null;
    const imgRes = await fetch(`${url}/rest/v1/ap_property_images?property_id=eq.${id}&select=url&order=sort_order`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      next: { revalidate: 300 },
    });
    const imgs = imgRes.ok ? ((await imgRes.json()) as { url: string }[]).map((i) => i.url) : [];
    return { ...(rows[0] as unknown as Property), images: imgs, facilities: (rows[0].facilities as string[]) ?? [] };
  } catch { return null; }
}
