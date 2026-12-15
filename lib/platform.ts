"use client";
import { getSupabase } from "./supabase";
import type { AppNotification, BlogPost, Locale, PriceHistory, Property, Review, SavedSearch } from "./types";

/** Bilingual inline helper for Phase 2/3 sections (ps first, en second). */
export const L = (locale: Locale, ps: string, en: string) => (locale === "ps" ? ps : en);
export const isRealId = (id?: string | null) => Boolean(id && !id.startsWith("sample-") && !id.startsWith("local-") && !id.startsWith("demo"));

/** Province capitals — map fallback when a listing has no exact pin. */
export const PROVINCE_COORDS: Record<string, [number, number]> = {
  Badakhshan: [37.12, 70.58], Badghis: [34.99, 63.13], Baghlan: [35.95, 68.7], Balkh: [36.71, 67.11],
  Bamyan: [34.82, 67.83], Daykundi: [33.72, 66.0], Farah: [32.37, 62.12], Faryab: [35.92, 64.78],
  Ghazni: [33.55, 68.42], Ghor: [34.52, 65.25], Helmand: [31.58, 64.37], Herat: [34.35, 62.2],
  Jowzjan: [36.66, 65.75], Kabul: [34.53, 69.17], Kandahar: [31.63, 65.72], Kapisa: [35.0, 69.62],
  Khost: [33.33, 69.92], Kunar: [34.87, 71.15], Kunduz: [36.73, 68.87], Laghman: [34.67, 70.21],
  Logar: [33.99, 69.04], Nangarhar: [34.43, 70.45], Nimroz: [31.0, 62.0], Nuristan: [35.42, 70.92],
  Paktia: [33.6, 69.23], Paktika: [32.68, 69.0], Panjshir: [35.3, 69.48], Parwan: [35.02, 69.24],
  Samangan: [36.26, 68.02], "Sar-e Pol": [35.22, 65.93], Takhar: [36.74, 69.53], Uruzgan: [32.63, 66.63],
  Wardak: [34.4, 68.4], Zabul: [32.1, 67.24],
};
export function coordsOf(p: Property): [number, number] {
  if (p.latitude && p.longitude) return [p.latitude, p.longitude];
  const base = PROVINCE_COORDS[p.province_en] ?? [34.53, 69.17];
  // Deterministic small offset so province-level pins do not stack exactly.
  let h = 0; for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 1000;
  return [base[0] + ((h % 40) - 20) / 500, base[1] + ((Math.floor(h / 40) % 40) - 20) / 500];
}

/* ---------- local helpers: compare + recently viewed ---------- */
const readIds = (key: string): string[] => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
export const compareIds = () => readIds("ap_compare");
export function toggleCompare(id: string): string[] {
  const cur = compareIds();
  const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur.slice(-2), id];
  localStorage.setItem("ap_compare", JSON.stringify(next));
  window.dispatchEvent(new Event("ap-compare"));
  return next;
}
export const recentIds = () => readIds("ap_recent");
export function recordRecent(id: string) {
  const next = [id, ...recentIds().filter((x) => x !== id)].slice(0, 8);
  localStorage.setItem("ap_recent", JSON.stringify(next));
}

/* ---------- notifications (graceful if v2 tables missing) ---------- */
export async function notify(userId: string | null | undefined, type: string, title_ps: string, title_en: string, link?: string) {
  const sb = getSupabase();
  if (!sb || !isRealId(userId)) return;
  try { await sb.from("ap_notifications").insert({ user_id: userId, type, title_ps, title_en, link: link ?? null }); } catch { /* v2 not installed yet */ }
}
export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const sb = getSupabase(); if (!sb) return [];
  try {
    const { data, error } = await sb.from("ap_notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(50);
    return error ? [] : ((data ?? []) as AppNotification[]);
  } catch { return []; }
}
export async function unreadCounts(userId: string): Promise<{ notifications: number; messages: number }> {
  const sb = getSupabase(); if (!sb || !isRealId(userId)) return { notifications: 0, messages: 0 };
  try {
    const [n, convs] = await Promise.all([
      sb.from("ap_notifications").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("is_read", false),
      sb.from("ap_conversations").select("id").or(`buyer_id.eq.${userId},owner_id.eq.${userId}`),
    ]);
    let messages = 0;
    const ids = (convs.data ?? []).map((c) => c.id as string);
    if (ids.length) {
      const { count } = await sb.from("ap_messages").select("id", { count: "exact", head: true })
        .in("conversation_id", ids).neq("sender_id", userId).is("read_at", null);
      messages = count ?? 0;
    }
    return { notifications: n.count ?? 0, messages };
  } catch { return { notifications: 0, messages: 0 }; }
}

/* ---------- reviews ---------- */
export async function fetchReviews(targetId: string): Promise<Review[]> {
  const sb = getSupabase(); if (!sb || !isRealId(targetId)) return [];
  try {
    const { data, error } = await sb.from("ap_reviews").select("*").eq("target_id", targetId).order("created_at", { ascending: false }).limit(50);
    if (error || !data?.length) return [];
    const ids = [...new Set(data.map((r) => r.reviewer_id as string))];
    const { data: profs } = await sb.from("ap_profiles").select("id,full_name").in("id", ids);
    const names = new Map((profs ?? []).map((p) => [p.id as string, p.full_name as string]));
    return data.map((r) => ({ ...r, reviewer_name: names.get(r.reviewer_id as string) })) as Review[];
  } catch { return []; }
}
export const avgRating = (rs: Review[]) => (rs.length ? rs.reduce((a, r) => a + r.rating, 0) / rs.length : 0);

/* ---------- saved searches (DB + local fallback) ---------- */
export function localSavedSearches(): SavedSearch[] {
  try { return JSON.parse(localStorage.getItem("ap_saved_searches") || "[]"); } catch { return []; }
}
export async function fetchSavedSearches(userId?: string): Promise<SavedSearch[]> {
  const sb = getSupabase();
  if (sb && isRealId(userId)) {
    try {
      const { data, error } = await sb.from("ap_saved_searches").select("*").eq("user_id", userId).order("created_at", { ascending: false });
      if (!error && data) return data as SavedSearch[];
    } catch { /* fall back */ }
  }
  return localSavedSearches();
}
export async function saveSearch(userId: string | undefined, name: string, criteria: Record<string, string>) {
  const sb = getSupabase();
  if (sb && isRealId(userId)) {
    try {
      const { error } = await sb.from("ap_saved_searches").insert({ user_id: userId, name, criteria });
      if (!error) return;
    } catch { /* local fallback */ }
  }
  const all = localSavedSearches();
  localStorage.setItem("ap_saved_searches", JSON.stringify([{ id: `local-${Date.now()}`, name, criteria, created_at: new Date().toISOString() }, ...all]));
}
export async function deleteSavedSearch(userId: string | undefined, id: string) {
  const sb = getSupabase();
  if (sb && isRealId(userId) && isRealId(id)) { try { await sb.from("ap_saved_searches").delete().eq("id", id); } catch { /* ignore */ } }
  localStorage.setItem("ap_saved_searches", JSON.stringify(localSavedSearches().filter((s) => s.id !== id)));
}
export function matchesCriteria(p: Property, c: Record<string, string>): boolean {
  if (c.listing && p.listing_type !== c.listing) return false;
  if (c.type && p.property_type !== c.type) return false;
  if (c.province && p.province_en !== c.province) return false;
  if (c.district && p.district_en !== c.district) return false;
  if (c.min && p.price < Number(c.min)) return false;
  if (c.max && p.price > Number(c.max)) return false;
  if (c.beds && p.bedrooms < Number(c.beds)) return false;
  if (c.q && ![p.title_ps, p.title_en, p.area].join(" ").toLowerCase().includes(c.q.toLowerCase())) return false;
  return true;
}

/* ---------- blog (DB, else seed articles) ---------- */
export const seedBlog: BlogPost[] = [
  { id: "seed-1", slug: "how-to-rent-house-afghanistan", published: true, created_at: "2026-12-15T08:00:00Z",
    title_ps: "په افغانستان کې کور څنګه په کرایه ونیسو؟", title_en: "How to rent a house in Afghanistan",
    excerpt_ps: "د کرایې کور موندلو، کتلو او تړون مهم ګامونه.", excerpt_en: "Key steps to find, inspect and agree on a rental home.",
    body_ps: "لومړی خپله بودیجه او سیمه وټاکئ. کور په خپلو سترګو وګورئ: اوبه، برېښنا، ګرمول او امنیت وڅېړئ. له خاوند سره په لیکلي ډول تړون وکړئ: کرایه، موده، پیشکي او د ترمیم مسؤلیت پکې ولیکئ. هېڅکله له نامعلوم کس سره له کتلو مخکې پیسې مه لېږئ.",
    body_en: "First set your budget and area. Visit the house yourself: check water, electricity, heating and security. Make a written agreement with the owner covering rent, duration, deposit and who pays for repairs. Never send money to a stranger before seeing the property." },
  { id: "seed-2", slug: "buying-land-checklist", published: true, created_at: "2026-12-14T08:00:00Z",
    title_ps: "د ځمکې اخیستلو مخکې دا وګورئ", title_en: "Checklist before buying land",
    excerpt_ps: "قباله، حدود، لاره او اوبه — د ځمکې اخیستلو مهم ټکي.", excerpt_en: "Deed, boundaries, road access and water — what to verify.",
    body_ps: "د ځمکې قباله او اسناد وګورئ او په محکمه یا ښاروالۍ کې یې تایید کړئ. حدود په خپله اندازه کړئ، لارې او اوبو ته لاسرسی وڅېړئ، او له ګاونډیانو پوښتنه وکړئ چې ځمکه شخړه نه لري. پیسې یوازې له اسنادو له تایید وروسته ورکړئ.",
    body_en: "Check the land deed and documents and verify them at the court or municipality. Measure the boundaries yourself, confirm road and water access, and ask neighbours whether the land has any dispute. Pay only after the documents are verified." },
  { id: "seed-3", slug: "sell-property-faster", published: true, created_at: "2026-12-13T08:00:00Z",
    title_ps: "خپل ملک څنګه ژر وپلورو؟", title_en: "How to sell your property faster",
    excerpt_ps: "ښه عکسونه، سمه بیه او روښانه معلومات پلور چټکوي.", excerpt_en: "Good photos, fair price and clear details sell faster.",
    body_ps: "په ورځ کې روښانه عکسونه واخلئ، ټولې کوټې وښایاست. بیه د سیمې له نورو ملکونو سره پرتله کړئ او واقعي یې وټاکئ. په اعلان کې مساحت، کوټې، اسانتیاوې او دقیق ځای ولیکئ. په ATAL PROPERTIES کې خپل ملک وړیا اضافه کړئ.",
    body_en: "Take bright daytime photos of every room. Compare your price with similar properties nearby and keep it realistic. List area, rooms, facilities and exact location. Add your property free on ATAL PROPERTIES." },
];
export async function fetchBlog(): Promise<BlogPost[]> {
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.from("ap_blog_posts").select("*").eq("published", true).order("created_at", { ascending: false }).limit(50);
      if (!error && data?.length) return data as BlogPost[];
    } catch { /* seed fallback */ }
  }
  return seedBlog;
}
export async function fetchBlogPost(slug: string): Promise<BlogPost | null> {
  const all = await fetchBlog();
  return all.find((p) => p.slug === slug) ?? null;
}

/* ---------- price history ---------- */
export async function fetchPriceHistory(propertyId: string): Promise<PriceHistory[]> {
  const sb = getSupabase(); if (!sb || !isRealId(propertyId)) return [];
  try {
    const { data, error } = await sb.from("ap_price_history").select("*").eq("property_id", propertyId).order("created_at", { ascending: false }).limit(20);
    return error ? [] : ((data ?? []) as PriceHistory[]);
  } catch { return []; }
}

/* ---------- image compression: max 1600px, JPEG 0.8 ---------- */
export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 600_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.8));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch { return file; }
}

export const fmtNum = (n: number, locale: Locale) => new Intl.NumberFormat(locale === "ps" ? "fa-AF" : "en-US").format(Math.round(n));
export const timeAgo = (iso: string, locale: Locale) => {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 3600) return L(locale, `${Math.floor(s / 60) || 1} دقیقې مخکې`, `${Math.floor(s / 60) || 1}m ago`);
  if (s < 86400) return L(locale, `${Math.floor(s / 3600)} ساعته مخکې`, `${Math.floor(s / 3600)}h ago`);
  return L(locale, `${Math.floor(s / 86400)} ورځې مخکې`, `${Math.floor(s / 86400)}d ago`);
};
