"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { BedDouble, Bath, Ruler, MapPin, Heart, BadgeCheck, Eye, Phone, MessageCircle, Share2, Flag, Check, ChevronLeft, ChevronRight, ShieldCheck, MessagesSquare, Calculator, PlayCircle, Box, DraftingCompass, TrendingDown } from "lucide-react";
import { L, fetchPriceHistory, isRealId, recordRecent } from "@/lib/platform";
import { fetchProperties } from "@/lib/data";
import { startConversation } from "./chat-client";
import { ReviewsSection } from "./reviews";
import { PropertyCard } from "./property-card";
import type { PriceHistory } from "@/lib/types";
const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), { ssr: false, loading: () => <div className="h-[320px] animate-pulse rounded-3xl glass" /> });
function videoEmbed(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
}
import { t, type DictKey } from "@/lib/i18n";
import { fetchProperty, fmtPrice, incrementViews, extraViews } from "@/lib/data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/store";
import type { Locale, Property } from "@/lib/types";

export function DetailClient({ locale, id }: { locale: Locale; id: string }) {
  const [p, setP] = useState<Property | null | undefined>(undefined);
  const [idx, setIdx] = useState(0); const [copied, setCopied] = useState(false);
  const [reportOpen, setReportOpen] = useState(false); const [reason, setReason] = useState("fake");
  const [reportMsg, setReportMsg] = useState(""); const [sent, setSent] = useState(false);
  const { favorites, toggleFavorite, user } = useAuth();
  const router = useRouter();
  const [similar, setSimilar] = useState<Property[]>([]);
  const [history, setHistory] = useState<PriceHistory[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  useEffect(() => { fetchProperty(id).then((r) => { setP(r); if (r) { void incrementViews(r.id); recordRecent(r.id); } }); }, [id]);
  useEffect(() => {
    if (!p) return;
    fetchProperties().then(({ items }) => setSimilar(items
      .filter((x) => x.id !== p.id && (x.province_en === p.province_en || x.property_type === p.property_type))
      .slice(0, 3)));
    fetchPriceHistory(p.id).then(setHistory);
  }, [p]);
  if (p === undefined) return <div className="mx-auto max-w-5xl px-4 pt-8"><div className="aspect-[16/10] animate-pulse rounded-3xl bg-white/10" /><div className="mt-5 h-8 w-2/3 animate-pulse rounded bg-white/10" /></div>;
  if (!p) return <div className="mx-auto max-w-3xl px-4 pt-16 text-center"><p className="text-xl font-bold">{t(locale, "noResults")}</p></div>;
  const title = locale === "ps" ? p.title_ps || p.title_en : p.title_en || p.title_ps;
  const desc = locale === "ps" ? p.description_ps || p.description_en : p.description_en || p.description_ps;
  const place = locale === "ps" ? `${p.area}، ${p.district_ps}، ${p.province_ps}` : `${p.area}, ${p.district_en}, ${p.province_en}`;
  const wa = `https://wa.me/${p.contact_whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`${t(locale, "whatsappMsg")} ${title} — ${fmtPrice(p, locale)}`)}`;
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* fall through */ } }
    await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000);
  };
  const sendReport = async () => {
    const row = { property_id: p.id.startsWith("sample-") || p.id.startsWith("local-") ? null : p.id, reason, message: reportMsg, property_ref: p.id };
    if (supabaseConfigured) { try { await getSupabase()!.from("ap_reports").insert(row); } catch { /* store locally below */ } }
    const prev = JSON.parse(localStorage.getItem("ap_reports") || "[]");
    localStorage.setItem("ap_reports", JSON.stringify([{ ...row, id: `report-${Date.now()}`, status: "open", created_at: new Date().toISOString() }, ...prev]));
    setSent(true);
  };
  const specs: [string, string | number][] = [
    [t(locale, "propertyType"), t(locale, p.property_type as DictKey)],
    ...(p.bedrooms ? [[t(locale, "bedrooms"), p.bedrooms] as [string, number]] : []),
    ...(p.bathrooms ? [[t(locale, "bathrooms"), p.bathrooms] as [string, number]] : []),
    ...(p.kitchens ? [[t(locale, "kitchens"), p.kitchens] as [string, number]] : []),
    ...(p.living_rooms ? [[t(locale, "livingRooms"), p.living_rooms] as [string, number]] : []),
    ...(p.floors ? [[t(locale, "floors"), p.floors] as [string, number]] : []),
    [t(locale, "area"), `${p.area_m2} m²`],
    ...(p.land_area_m2 ? [[t(locale, "landArea"), `${p.land_area_m2} m²`] as [string, string]] : []),
    ...(p.year_built ? [[t(locale, "yearBuilt"), p.year_built] as [string, number]] : []),
    [t(locale, "furnished"), p.furnished ? "✓" : "—"],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-slate-900 shadow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[idx] || "/app-icon/512"} alt={title} className="aspect-[16/10] w-full object-cover sm:aspect-[21/10]" />
        <span className={`absolute start-4 top-4 rounded-full px-4 py-1.5 font-extrabold text-white ${p.listing_type === "rent" ? "bg-emerald-600" : "btn-grad"}`}>{p.listing_type === "rent" ? t(locale, "forRent") : t(locale, "forSale")}</span>
        {p.is_sample && <span className="absolute bottom-4 start-4 rounded-full bg-amber-400 px-3 py-1 font-extrabold text-[#451a03]">{t(locale, "sample")}</span>}
        {p.images.length > 1 && <>
          <button aria-label="Previous" onClick={() => setIdx((idx - 1 + p.images.length) % p.images.length)} className="absolute start-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-[#05080f]/80 backdrop-blur-xl shadow"><ChevronLeft className="rtl:rotate-180" /></button>
          <button aria-label="Next" onClick={() => setIdx((idx + 1) % p.images.length)} className="absolute end-3 top-1/2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-[#05080f]/80 backdrop-blur-xl shadow"><ChevronRight className="rtl:rotate-180" /></button>
        </>}
      </div>
      {p.images.length > 1 && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">{p.images.map((src, i) => (
        <button key={src + i} onClick={() => setIdx(i)} className={`shrink-0 overflow-hidden rounded-2xl ring-4 ${i === idx ? "ring-cyan-400/60" : "ring-transparent"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="h-20 w-28 object-cover" />
        </button>))}</div>}
      {p.video_url && (videoEmbed(p.video_url)
        ? <div className="mt-4 overflow-hidden rounded-3xl bg-black"><iframe src={videoEmbed(p.video_url)!} title="Video" className="aspect-video w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>
        : <a href={p.video_url} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 font-extrabold text-cyan-300"><PlayCircle />{L(locale, "ویډیو وګوره", "Watch video")}</a>)}
      <div className="mt-3 flex flex-wrap gap-2">
        {p.tour_url && <a href={p.tour_url} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-2 rounded-full bg-brand-900 px-5 font-extrabold text-white"><Box size={19} />{L(locale, "مجازي لیدنه (360°)", "Virtual tour (360°)")}</a>}
        {p.floor_plan_url && <a href={p.floor_plan_url} target="_blank" rel="noreferrer" className="flex min-h-12 items-center gap-2 rounded-full glass px-5 font-extrabold text-cyan-300 ring-1 ring-white/10"><DraftingCompass size={19} />{L(locale, "د کور نقشه", "Floor plan")}</a>}
      </div>
      {p.floor_plan_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.floor_plan_url} alt={L(locale, "د کور نقشه", "Floor plan")} className="mt-3 max-h-96 w-full rounded-3xl glass object-contain ring-1 ring-white/10" />)}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <p className="text-3xl font-extrabold text-cyan-300">{fmtPrice(p, locale)}{p.listing_type === "rent" && <span className="text-base font-semibold text-slate-400"> / {t(locale, p.rent_period ?? "month")}</span>}</p>
          <h1 className="mt-1 break-words text-2xl font-extrabold sm:text-3xl">{title}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-slate-400">
            <span className="flex items-center gap-1"><MapPin size={18} />{place}</span>
            <span className="flex items-center gap-1"><Eye size={18} />{p.views + extraViews(p.id)} {t(locale, "views")}</span>
            {p.verified && <span className="flex items-center gap-1 text-emerald-300"><BadgeCheck size={18} />{t(locale, "verified")}</span>}
          </p>
          <div className="mt-4 flex flex-wrap gap-4 rounded-3xl glass p-4 font-bold ring-1 ring-white/10">
            {p.bedrooms > 0 && <span className="flex items-center gap-1.5"><BedDouble />{p.bedrooms} {t(locale, "bedrooms")}</span>}
            {p.bathrooms > 0 && <span className="flex items-center gap-1.5"><Bath />{p.bathrooms} {t(locale, "bathrooms")}</span>}
            <span className="flex items-center gap-1.5"><Ruler />{p.area_m2} m²</span>
          </div>
          <section className="mt-6 rounded-3xl glass p-5 ring-1 ring-white/10 sm:p-6">
            <h2 className="text-xl font-extrabold">{t(locale, "description")}</h2>
            <p className="mt-2 whitespace-pre-wrap break-words leading-8 text-slate-200">{desc}</p>
          </section>
          <section className="mt-5 rounded-3xl glass p-5 ring-1 ring-white/10 sm:p-6">
            <h2 className="text-xl font-extrabold">{t(locale, "details")}</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
              {specs.map(([k, v]) => <div key={k}><dt className="text-sm font-semibold text-slate-400">{k}</dt><dd className="font-extrabold">{v}</dd></div>)}
            </dl>
            <h3 className="mt-6 text-lg font-extrabold">{t(locale, "facilities")}</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {p.facilities.map((f) => <span key={f} className="flex items-center gap-1 rounded-full bg-cyan-400/10 px-3 py-1.5 font-bold text-cyan-200"><Check size={16} />{t(locale, f as DictKey)}</span>)}
            </div>
            <h3 className="mt-6 text-lg font-extrabold">{t(locale, "location")}</h3>
            <p className="mt-1 font-semibold text-slate-300">{place}{p.address ? ` — ${p.address}` : ""}</p>
            <div className="mt-3"><MapView locale={locale} items={[p]} height={320} /></div>
            {!p.latitude && <p className="mt-2 text-sm font-semibold text-slate-400">{L(locale, "نقشه د سیمې اټکلي ځای ښيي.", "Map shows the approximate area.")}</p>}
          </section>
          {history.length > 0 && <section className="mt-5 rounded-3xl glass p-5 ring-1 ring-white/10 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-extrabold"><TrendingDown className="text-cyan-400" />{L(locale, "د بیې تاریخ", "Price history")}</h2>
            <ul className="mt-3 grid gap-2">
              {history.map((h) => <li key={h.id} className="flex flex-wrap justify-between gap-2 rounded-2xl bg-white/[0.04] px-4 py-3 font-bold">
                <span>{new Date(h.created_at).toLocaleDateString(locale === "ps" ? "fa-AF" : "en-GB")}</span>
                <span className={h.new_price < h.old_price ? "text-emerald-300" : "text-red-300"}>
                  {h.old_price.toLocaleString()} → {h.new_price.toLocaleString()} {h.currency}</span></li>)}
            </ul>
          </section>}
          <ReviewsSection locale={locale} targetId={p.owner_id} targetName={p.contact_name} propertyId={p.id} />
          {similar.length > 0 && <section className="mt-8">
            <h2 className="mb-4 text-2xl font-extrabold">{L(locale, "ورته ملکونه", "Similar properties")}</h2>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{similar.map((x) => <PropertyCard key={x.id} p={x} locale={locale} />)}</div>
          </section>}
        </div>

        <aside className="rounded-3xl glass p-5 shadow-lg shadow-black/30 ring-1 ring-white/10 lg:sticky lg:top-24">
          <p className="font-bold text-slate-400">{t(locale, "owner")}</p>
          <p className="mt-1 flex items-center gap-2 text-lg font-extrabold">{p.contact_name}{p.verified && <BadgeCheck className="text-emerald-300" />}</p>
          <a href={`tel:${p.contact_phone}`} className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl btn-grad text-lg font-extrabold text-white"><Phone />{t(locale, "call")}</a>
          <a href={wa} target="_blank" rel="noreferrer" className="mt-2 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-lg font-extrabold text-white"><MessageCircle />{t(locale, "whatsapp")}</a>
          {isRealId(p.owner_id) && user?.id !== p.owner_id && (
            <button disabled={chatBusy} onClick={async () => {
              if (!user) { router.push(`/${locale}/login`); return; }
              setChatBusy(true);
              const convId = await startConversation(user.id, p.owner_id!, p.id, title);
              setChatBusy(false);
              if (convId) router.push(`/${locale}/messages/${convId}`);
              else window.open(wa, "_blank");
            }} className="mt-2 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-900 text-lg font-extrabold text-white disabled:opacity-50">
              <MessagesSquare />{L(locale, "پیغام ولېږه", "Send message")}</button>
          )}
          <Link href={`/${locale}/calculator`} className="mt-2 flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-cyan-400/10 font-extrabold text-cyan-200">
            <Calculator size={19} />{L(locale, "میاشتنی قسط حساب کړه", "Calculate monthly installment")}</Link>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button onClick={() => toggleFavorite(p.id)} className="flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-white/[0.06] font-extrabold">
              <Heart size={19} className={favorites.includes(p.id) ? "fill-red-500 text-red-500" : ""} />{favorites.includes(p.id) ? t(locale, "saved") : t(locale, "save")}
            </button>
            <button onClick={share} className="flex min-h-12 items-center justify-center gap-1.5 rounded-2xl bg-white/[0.06] font-extrabold">
              {copied ? <Check size={19} className="text-emerald-300" /> : <Share2 size={19} />}{copied ? t(locale, "copied") : t(locale, "share")}
            </button>
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-300"><ShieldCheck className="mt-0.5 shrink-0" size={18} />{t(locale, "safety")}</p>
          <button onClick={() => setReportOpen(!reportOpen)} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl font-bold text-red-300 ring-1 ring-red-400/30"><Flag size={18} />{t(locale, "report")}</button>
          {reportOpen && (sent
            ? <p className="mt-3 rounded-2xl bg-emerald-500/10 p-3 font-bold text-emerald-300">{t(locale, "reportSent")}</p>
            : <div className="mt-3 grid gap-2">
                <select value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-12 rounded-2xl border border-white/10 px-3 font-semibold" aria-label={t(locale, "reportReason")}>
                  {["fake", "scam", "wrong_price", "wrong_location", "sold_rented", "other"].map((r) => <option key={r} value={r}>{r.replaceAll("_", " ")}</option>)}
                </select>
                <textarea value={reportMsg} onChange={(e) => setReportMsg(e.target.value)} rows={3} className="rounded-2xl border border-white/10 p-3" placeholder={t(locale, "reportReason")} />
                <button onClick={sendReport} className="min-h-12 rounded-2xl bg-red-600 font-extrabold text-white">{t(locale, "send")}</button>
              </div>)}
        </aside>
      </div>
    </div>
  );
}
