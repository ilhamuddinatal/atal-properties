"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Search, SlidersHorizontal, Map as MapIcon, LayoutGrid, BellPlus, GitCompareArrows } from "lucide-react";
import { L, compareIds, saveSearch } from "@/lib/platform";
import { useAuth } from "@/lib/store";
const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), { ssr: false, loading: () => <div className="h-[420px] animate-pulse rounded-3xl bg-white" /> });
import { t, type DictKey } from "@/lib/i18n";
import { provinces, districtsOf } from "@/lib/locations";
import { fetchProperties } from "@/lib/data";
import { PropertyCard, SkeletonCards } from "./property-card";
import { PROPERTY_TYPES, type Locale, type Property } from "@/lib/types";

const inputCls = "min-h-12 w-full min-w-0 rounded-2xl border border-slate-300 bg-white px-3 font-semibold text-slate-800";
export function ListingsClient({ locale }: { locale: Locale }) {
  const sp = useSearchParams();
  const [items, setItems] = useState<Property[] | null>(null); const [sample, setSample] = useState(false);
  const [q, setQ] = useState(sp.get("q") ?? ""); const [listing, setListing] = useState(sp.get("listing") ?? "");
  const [type, setType] = useState(sp.get("type") ?? ""); const [province, setProvince] = useState(sp.get("province") ?? "");
  const [district, setDistrict] = useState(""); const [min, setMin] = useState(""); const [max, setMax] = useState("");
  const [beds, setBeds] = useState(""); const [baths, setBaths] = useState("");
  const [furnished, setFurnished] = useState(false); const [verified, setVerified] = useState(false);
  const [sort, setSort] = useState("newest"); const [shown, setShown] = useState(9); const [open, setOpen] = useState(false);
  const [view, setView] = useState<"list" | "map">("list"); const [savedMsg, setSavedMsg] = useState("");
  const [compareCount, setCompareCount] = useState(0);
  const { user } = useAuth();
  useEffect(() => {
    const sync = () => setCompareCount(compareIds().length);
    sync(); window.addEventListener("ap-compare", sync);
    return () => window.removeEventListener("ap-compare", sync);
  }, []);
  const doSaveSearch = async () => {
    const criteria: Record<string, string> = { q, listing, type, province, district, min, max, beds };
    const name = [q, type, province, listing].filter(Boolean).join(" · ") || L(locale, "زما لټون", "My search");
    await saveSearch(user?.id, name, criteria);
    setSavedMsg(L(locale, "لټون Save شو. نوی سم ملک راشي، خبر به شې.", "Search saved. We will notify you about new matches."));
  };
  useEffect(() => { fetchProperties().then((r) => { setItems(r.items); setSample(r.usingSample); }); }, []);
  const filtered = useMemo(() => {
    let out = [...(items ?? [])];
    const needle = q.trim().toLowerCase();
    if (needle) out = out.filter((p) => [p.title_ps, p.title_en, p.area, p.province_en, p.province_ps, p.district_en, p.district_ps].join(" ").toLowerCase().includes(needle));
    if (listing) out = out.filter((p) => p.listing_type === listing);
    if (type) out = out.filter((p) => p.property_type === type);
    if (province) out = out.filter((p) => p.province_en === province);
    if (district) out = out.filter((p) => p.district_en === district);
    if (min) out = out.filter((p) => p.price >= Number(min));
    if (max) out = out.filter((p) => p.price <= Number(max));
    if (beds) out = out.filter((p) => p.bedrooms >= Number(beds));
    if (baths) out = out.filter((p) => p.bathrooms >= Number(baths));
    if (furnished) out = out.filter((p) => p.furnished);
    if (verified) out = out.filter((p) => p.verified);
    if (sort === "priceLow") out.sort((a, b) => a.price - b.price);
    else if (sort === "priceHigh") out.sort((a, b) => b.price - a.price);
    else if (sort === "mostViewed") out.sort((a, b) => b.views - a.views);
    else out.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return out;
  }, [items, q, listing, type, province, district, min, max, beds, baths, furnished, verified, sort]);
  const clear = () => { setQ(""); setListing(""); setType(""); setProvince(""); setDistrict(""); setMin(""); setMax(""); setBeds(""); setBaths(""); setFurnished(false); setVerified(false); };
  const filterBox = (
    <div className="grid gap-3">
      <div className="grid grid-cols-3 gap-2">
        {[{ v: "", l: t(locale, "all") }, { v: "rent", l: t(locale, "rent") }, { v: "sale", l: t(locale, "sale") }].map((o) => (
          <button key={o.v} onClick={() => setListing(o.v)} className={`min-h-12 rounded-2xl font-extrabold ${listing === o.v ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{o.l}</button>
        ))}
      </div>
      <label className="font-bold">{t(locale, "propertyType")}
        <select value={type} onChange={(e) => setType(e.target.value)} className={inputCls}>
          <option value="">{t(locale, "all")}</option>
          {PROPERTY_TYPES.map((tp) => <option key={tp} value={tp}>{t(locale, tp as DictKey)}</option>)}
        </select></label>
      <label className="font-bold">{t(locale, "province")}
        <select value={province} onChange={(e) => { setProvince(e.target.value); setDistrict(""); }} className={inputCls}>
          <option value="">{t(locale, "allProvinces")}</option>
          {provinces.map((p) => <option key={p.name_en} value={p.name_en}>{locale === "ps" ? p.name_ps : p.name_en}</option>)}
        </select></label>
      <label className="font-bold">{t(locale, "district")}
        <select value={district} onChange={(e) => setDistrict(e.target.value)} className={inputCls} disabled={!province}>
          <option value="">{t(locale, "all")}</option>
          {districtsOf(province).map((d) => <option key={d.name_en} value={d.name_en}>{locale === "ps" ? d.name_ps : d.name_en}</option>)}
        </select></label>
      <div className="grid grid-cols-2 gap-2">
        <label className="font-bold">{t(locale, "priceMin")}<input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} className={inputCls} placeholder="0" /></label>
        <label className="font-bold">{t(locale, "priceMax")}<input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} className={inputCls} placeholder="∞" /></label>
        <label className="font-bold">{t(locale, "bedrooms")}<select value={beds} onChange={(e) => setBeds(e.target.value)} className={inputCls}><option value="">{t(locale, "all")}</option>{[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n}+</option>)}</select></label>
        <label className="font-bold">{t(locale, "bathrooms")}<select value={baths} onChange={(e) => setBaths(e.target.value)} className={inputCls}><option value="">{t(locale, "all")}</option>{[1,2,3,4].map((n) => <option key={n} value={n}>{n}+</option>)}</select></label>
      </div>
      <label className="flex min-h-12 items-center gap-3 font-bold"><input type="checkbox" checked={furnished} onChange={(e) => setFurnished(e.target.checked)} className="size-6 accent-blue-700" />{t(locale, "furnished")}</label>
      <label className="flex min-h-12 items-center gap-3 font-bold"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} className="size-6 accent-blue-700" />{t(locale, "verifiedOnly")}</label>
      <button onClick={clear} className="min-h-12 rounded-2xl bg-slate-100 font-extrabold text-slate-700">{t(locale, "clear")}</button>
    </div>
  );
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold">{t(locale, "search")}</h1>
      {sample && items && <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 font-semibold text-amber-900 ring-1 ring-amber-200">⚠️ {t(locale, "demoNote")}</p>}
      <div className="mt-5 flex gap-2">
        <label className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-white px-3 ring-1 ring-slate-300">
          <Search className="shrink-0 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(locale, "searchPlaceholder")} className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        <button onClick={() => setOpen(!open)} className="flex min-h-14 items-center gap-2 rounded-2xl bg-brand-600 px-4 font-extrabold text-white lg:hidden">
          <SlidersHorizontal size={20} />{t(locale, "filters")}
        </button>
      </div>
      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={`${open ? "block" : "hidden"} rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:sticky lg:top-24 lg:block`}>
          <h2 className="mb-4 text-xl font-extrabold">{t(locale, "filters")}</h2>{filterBox}
        </aside>
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-bold text-slate-600">{items ? `${filtered.length} ${t(locale, "results")}` : t(locale, "loading")}</p>
            <span className="flex gap-2">
              <button onClick={() => setView(view === "map" ? "list" : "map")} className="flex min-h-12 items-center gap-2 rounded-2xl bg-brand-600 px-4 font-extrabold text-white">
                {view === "map" ? <LayoutGrid size={18} /> : <MapIcon size={18} />}{view === "map" ? L(locale, "لیست", "List") : L(locale, "نقشه", "Map")}</button>
              <button onClick={doSaveSearch} className="flex min-h-12 items-center gap-2 rounded-2xl bg-white px-4 font-extrabold text-brand-700 ring-1 ring-slate-300">
                <BellPlus size={18} />{L(locale, "لټون Save کړه", "Save search")}</button>
            </span>
            <label className="flex items-center gap-2 font-bold">{t(locale, "sort")}
              <select value={sort} onChange={(e) => setSort(e.target.value)} className="min-h-12 rounded-2xl border border-slate-300 bg-white px-3 font-semibold">
                <option value="newest">{t(locale, "newest")}</option><option value="priceLow">{t(locale, "priceLow")}</option>
                <option value="priceHigh">{t(locale, "priceHigh")}</option><option value="mostViewed">{t(locale, "mostViewed")}</option>
              </select></label>
          </div>
          {savedMsg && <p className="mb-4 rounded-2xl bg-emerald-50 p-3 font-bold text-emerald-900">{savedMsg}</p>}
          {view === "map" && items && filtered.length > 0 && <div className="mb-5"><MapView locale={locale} items={filtered.slice(0, 100)} height={480} /></div>}
          {!items ? <SkeletonCards /> : filtered.length === 0
            ? <div className="rounded-3xl bg-white p-10 text-center"><p className="text-lg font-bold text-slate-600">{t(locale, "noResults")}</p>
                <button onClick={clear} className="mt-4 min-h-12 rounded-full bg-brand-600 px-6 font-extrabold text-white">{t(locale, "clear")}</button></div>
            : <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{filtered.slice(0, shown).map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>
                {shown < filtered.length && <button onClick={() => setShown(shown + 9)} className="mx-auto mt-8 block min-h-14 rounded-full bg-brand-600 px-8 text-lg font-extrabold text-white">{t(locale, "loadMore")}</button>}
              </>}
        </section>
      </div>
      {compareCount > 0 && (
        <Link href={`/${locale}/compare`} className="fixed bottom-20 start-1/2 z-40 flex min-h-14 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-brand-900 px-6 text-lg font-extrabold text-white shadow-2xl rtl:translate-x-1/2 md:bottom-6">
          <GitCompareArrows />{L(locale, "پرتله کړه", "Compare")} ({compareCount})
        </Link>
      )}
    </div>
  );
}
