"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BedDouble, Bath, Ruler, MapPin, Heart, BadgeCheck, Eye, Star, GitCompareArrows } from "lucide-react";
import { L, compareIds, toggleCompare } from "@/lib/platform";
import { t } from "@/lib/i18n";
import { fmtPrice, extraViews } from "@/lib/data";
import { useAuth } from "@/lib/store";
import type { Locale, Property } from "@/lib/types";

export function PropertyCard({ p, locale }: { p: Property; locale: Locale }) {
  const { favorites, toggleFavorite } = useAuth();
  const fav = favorites.includes(p.id);
  const [inCompare, setInCompare] = useState(false);
  useEffect(() => {
    const sync = () => setInCompare(compareIds().includes(p.id));
    sync(); window.addEventListener("ap-compare", sync);
    return () => window.removeEventListener("ap-compare", sync);
  }, [p.id]);
  const title = locale === "ps" ? p.title_ps || p.title_en : p.title_en || p.title_ps;
  const place = locale === "ps" ? `${p.area}، ${p.district_ps}، ${p.province_ps}` : `${p.area}, ${p.district_en}, ${p.province_en}`;
  return (
    <article className="fade-up group min-w-0 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg">
      <div className="relative">
        <Link href={`/${locale}/properties/${p.id}`} aria-label={title}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.images[0] || "/app-icon/512"} alt={title} loading="lazy" className="aspect-[4/3] w-full object-cover" />
        </Link>
        <span className={`absolute start-3 top-3 rounded-full px-3 py-1 text-sm font-extrabold text-white ${p.listing_type === "rent" ? "bg-emerald-600" : "bg-brand-600"}`}>
          {p.listing_type === "rent" ? t(locale, "forRent") : t(locale, "forSale")}
        </span>
        {p.is_sample && <span className="absolute bottom-3 start-3 rounded-full bg-amber-400 px-3 py-1 text-sm font-extrabold text-amber-950">{t(locale, "sample")}</span>}
        {(p.featured || p.is_featured) && <span className="absolute bottom-3 end-3 flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-sm font-bold text-amber-300"><Star size={15} />{t(locale, "featuredBadge")}</span>}
        <button aria-label={L(locale, "پرتله کړه", "Compare")} title={L(locale, "پرتله کړه", "Compare")} onClick={() => toggleCompare(p.id)}
          className={`absolute end-3 top-16 grid size-11 place-items-center rounded-full shadow ${inCompare ? "bg-brand-600 text-white" : "bg-white/95 text-slate-600"}`}>
          <GitCompareArrows size={20} />
        </button>
        <button aria-label={t(locale, "save")} onClick={() => toggleFavorite(p.id)}
          className="absolute end-3 top-3 grid size-11 place-items-center rounded-full bg-white/95 shadow">
          <Heart size={20} className={fav ? "fill-red-500 text-red-500" : "text-slate-600"} />
        </button>
      </div>
      <div className="p-4">
        <p className="text-xl font-extrabold text-brand-700">
          {fmtPrice(p, locale)}
          {p.listing_type === "rent" && <span className="text-sm font-semibold text-slate-500"> / {t(locale, p.rent_period ?? "month")}</span>}
        </p>
        <Link href={`/${locale}/properties/${p.id}`} className="mt-1 line-clamp-1 block text-lg font-bold text-slate-900">{title}</Link>
        <p className="mt-1 flex items-center gap-1 truncate text-slate-500"><MapPin size={16} className="shrink-0" />{place}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-sm font-semibold text-slate-600">
          {p.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble size={17} />{p.bedrooms}</span>}
          {p.bathrooms > 0 && <span className="flex items-center gap-1"><Bath size={17} />{p.bathrooms}</span>}
          <span className="flex items-center gap-1"><Ruler size={17} />{p.area_m2} m²</span>
          <span className="flex items-center gap-1"><Eye size={17} />{p.views + extraViews(p.id)}</span>
          {p.verified && <span className="flex items-center gap-1 text-emerald-600"><BadgeCheck size={17} />{t(locale, "verified")}</span>}
        </div>
      </div>
    </article>
  );
}

export function SkeletonCards() {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3,4,5,6].map((i) => <div key={i} className="animate-pulse overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200"><div className="aspect-[4/3] bg-slate-200" /><div className="space-y-3 p-4"><div className="h-6 w-1/2 rounded bg-slate-200" /><div className="h-5 w-3/4 rounded bg-slate-200" /><div className="h-4 w-2/3 rounded bg-slate-200" /></div></div>)}</div>;
}
