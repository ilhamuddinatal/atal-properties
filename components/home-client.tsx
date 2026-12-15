"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, Home, Building, Castle, Store, Briefcase, LandPlot, Warehouse, KeyRound, Tag, ShieldCheck, MessageCircle, PlusCircle, MapPin } from "lucide-react";
import { t, type DictKey } from "@/lib/i18n";
import { provinces } from "@/lib/locations";
import { fetchProperties } from "@/lib/data";
import { PropertyCard, SkeletonCards } from "./property-card";
import type { Locale, Property, PropertyType } from "@/lib/types";

const cats: { key: string; label: DictKey; icon: typeof Home; href: string }[] = [
  { key: "rent", label: "rent", icon: KeyRound, href: "properties?listing=rent" },
  { key: "sale", label: "sale", icon: Tag, href: "properties?listing=sale" },
  { key: "house", label: "house", icon: Home, href: "properties?type=house" },
  { key: "apartment", label: "apartment", icon: Building, href: "properties?type=apartment" },
  { key: "shop", label: "shop", icon: Store, href: "properties?type=shop" },
  { key: "office", label: "office", icon: Briefcase, href: "properties?type=office" },
  { key: "land", label: "land", icon: LandPlot, href: "properties?type=land" },
  { key: "villa", label: "villa", icon: Castle, href: "properties?type=villa" },
  { key: "warehouse", label: "warehouse", icon: Warehouse, href: "properties?type=warehouse" },
];

export function HomeClient({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [q, setQ] = useState(""); const [province, setProvince] = useState(""); const [listing, setListing] = useState("");
  const [items, setItems] = useState<Property[] | null>(null); const [sample, setSample] = useState(false);
  useEffect(() => { fetchProperties().then((r) => { setItems(r.items); setSample(r.usingSample); }); }, []);
  const go = () => {
    const p = new URLSearchParams();
    if (q) p.set("q", q); if (province) p.set("province", province); if (listing) p.set("listing", listing);
    router.push(`/${locale}/properties?${p}`);
  };
  const featured = (items ?? []).filter((p) => p.featured).slice(0, 3);
  const latest = (items ?? []).slice(0, 6);
  return (
    <>
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-700 via-brand-600 to-brand-500 text-white">
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white,transparent_35%),radial-gradient(circle_at_85%_10%,#f59e0b,transparent_30%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 md:pt-20">
          <h1 className="fade-up max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">{t(locale, "tagline")}</h1>
          <p className="mt-3 max-w-2xl text-lg text-brand-50">ATAL PROPERTIES — {locale === "ps" ? "په ټول افغانستان کې کور، اپارتمان، دوکان او ځمکه د کرایې او خرڅلاو لپاره." : "Houses, apartments, shops and land for rent and sale across Afghanistan."}</p>
          <div className="mt-7 rounded-3xl bg-white p-3 shadow-2xl">
            <div className="mb-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Listing type">
              {[{ v: "", l: t(locale, "all") }, { v: "rent", l: t(locale, "rent") }, { v: "sale", l: t(locale, "sale") }].map((o) => (
                <button key={o.v} onClick={() => setListing(o.v)} className={`min-h-12 rounded-2xl font-extrabold ${listing === o.v ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>{o.l}</button>
              ))}
            </div>
            <div className="grid gap-2 md:grid-cols-[1fr_240px_auto]">
              <label className="flex min-h-14 items-center gap-2 rounded-2xl border border-slate-200 px-3">
                <Search className="shrink-0 text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()}
                  placeholder={t(locale, "searchPlaceholder")} className="min-w-0 flex-1 bg-transparent text-slate-900 outline-none" />
              </label>
              <select value={province} onChange={(e) => setProvince(e.target.value)} className="min-h-14 rounded-2xl border border-slate-200 px-3 font-semibold text-slate-800" aria-label={t(locale, "province")}>
                <option value="">{t(locale, "allProvinces")}</option>
                {provinces.map((p) => <option key={p.name_en} value={p.name_en}>{locale === "ps" ? p.name_ps : p.name_en}</option>)}
              </select>
              <button onClick={go} className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-accent-500 px-7 text-lg font-extrabold text-white shadow">
                <Search />{t(locale, "search")}
              </button>
            </div>
          </div>
          <div className="no-scrollbar mt-6 flex gap-3 overflow-x-auto pb-1">
            {cats.map(({ key, label, icon: Icon, href }) => (
              <Link key={key} href={`/${locale}/${href}`} className="flex min-w-20 flex-col items-center gap-1.5 rounded-2xl bg-white/15 px-3 py-3 font-bold backdrop-blur transition hover:bg-white/25">
                <Icon size={24} />{t(locale, label)}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {sample && items && <p className="mt-6 rounded-2xl bg-amber-50 px-4 py-3 font-semibold text-amber-900 ring-1 ring-amber-200">⚠️ {t(locale, "demoNote")}</p>}
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-slate-900">{t(locale, "featured")}</h2>
            <Link className="font-bold text-brand-700" href={`/${locale}/properties`}>{t(locale, "viewAll")}</Link>
          </div>
          {!items ? <SkeletonCards /> : featured.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div> : <p className="rounded-3xl bg-white p-8 text-center font-semibold text-slate-500">{t(locale, "noResults")}</p>}
        </section>
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-extrabold text-slate-900">{t(locale, "latest")}</h2>
          {!items ? <SkeletonCards /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{latest.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>}
        </section>

        <section className="mt-14 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <h2 className="text-2xl font-extrabold">{t(locale, "howTitle")}</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[{ icon: Search, h: t(locale, "how1"), d: t(locale, "how1d") }, { icon: MessageCircle, h: t(locale, "how2"), d: t(locale, "how2d") }, { icon: PlusCircle, h: t(locale, "how3"), d: t(locale, "how3d") }].map(({ icon: Icon, h, d }, i) => (
              <div key={h} className="rounded-3xl bg-brand-50 p-5">
                <span className="grid size-12 place-items-center rounded-2xl bg-brand-600 text-white"><Icon /></span>
                <p className="mt-3 text-lg font-extrabold">{i + 1}. {h}</p><p className="mt-1 text-slate-600">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-emerald-50 p-4 font-semibold text-emerald-900"><ShieldCheck className="mt-0.5 shrink-0" />{t(locale, "safety")}</p>
        </section>

        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-extrabold"><MapPin className="text-brand-600" />{t(locale, "browseProvinces")}</h2>
          <div className="flex flex-wrap gap-2">
            {provinces.map((p) => (
              <Link key={p.name_en} href={`/${locale}/properties?province=${encodeURIComponent(p.name_en)}`}
                className="rounded-full bg-white px-4 py-2.5 font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-brand-50 hover:text-brand-700">
                {locale === "ps" ? p.name_ps : p.name_en}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
export type { PropertyType };
