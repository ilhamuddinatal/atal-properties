"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Calculator, GitCompareArrows, Search, Trash2, X } from "lucide-react";
import { L, compareIds, deleteSavedSearch, fetchSavedSearches, fmtNum, matchesCriteria, toggleCompare } from "@/lib/platform";
import { fetchProperties, fmtPrice } from "@/lib/data";
import { useAuth } from "@/lib/store";
import type { Locale, Property, SavedSearch } from "@/lib/types";

const inputCls = "min-h-12 w-full min-w-0 rounded-2xl border border-slate-300 bg-white px-3 font-semibold";

/** Mortgage / installment calculator (AFN + USD). */
export function CalculatorClient({ locale, initialPrice = 0, initialCurrency = "AFN" }: { locale: Locale; initialPrice?: number; initialCurrency?: "AFN" | "USD" }) {
  const [price, setPrice] = useState(initialPrice || 3000000);
  const [downPct, setDownPct] = useState(20);
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(8);
  const [currency, setCurrency] = useState<"AFN" | "USD">(initialCurrency);
  const { down, loan, monthly, total } = useMemo(() => {
    const down = (price * downPct) / 100;
    const loan = Math.max(0, price - down);
    const n = Math.max(1, years * 12);
    const r = rate / 100 / 12;
    const monthly = r > 0 ? (loan * r) / (1 - Math.pow(1 + r, -n)) : loan / n;
    return { down, loan, monthly, total: down + monthly * n };
  }, [price, downPct, years, rate]);
  const money = (n: number) => `${fmtNum(n, locale)} ${currency === "AFN" ? L(locale, "افغانۍ", "AFN") : "$"}`;
  const slider = (label: string, value: number, set: (n: number) => void, min: number, max: number, suffix: string) => (
    <label className="font-bold">{label}: <span className="text-brand-700">{fmtNum(value, locale)}{suffix}</span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => set(Number(e.target.value))} className="mt-1 w-full accent-blue-700" /></label>
  );
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Calculator className="text-brand-600" />{L(locale, "د قسط حسابوونکی", "Installment calculator")}</h1>
      <p className="mt-2 font-semibold text-slate-600">{L(locale, "د کور بیه، پیشکي او موده وټاکه، میاشتنی قسط به درته وښیو.", "Set price, down payment and term to see the monthly installment.")}</p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section className="grid gap-5 rounded-3xl bg-white p-6 ring-1 ring-slate-200">
          <div className="grid grid-cols-[1fr_110px] gap-2">
            <label className="font-bold">{L(locale, "د ملک بیه", "Property price")}
              <input inputMode="numeric" value={price || ""} onChange={(e) => setPrice(Number(e.target.value.replace(/\D/g, "")) || 0)} className={inputCls} /></label>
            <label className="font-bold">{L(locale, "اسعار", "Currency")}
              <select value={currency} onChange={(e) => setCurrency(e.target.value as "AFN" | "USD")} className={inputCls}>
                <option value="AFN">AFN</option><option value="USD">USD $</option></select></label>
          </div>
          {slider(L(locale, "پیشکي", "Down payment"), downPct, setDownPct, 0, 90, "%")}
          {slider(L(locale, "موده (کلونه)", "Term (years)"), years, setYears, 1, 30, "")}
          {slider(L(locale, "کلنۍ ګټه / سود", "Annual rate"), rate, setRate, 0, 25, "%")}
        </section>
        <section className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white">
          <p className="font-bold text-brand-100">{L(locale, "میاشتنی قسط", "Monthly installment")}</p>
          <p className="mt-1 text-4xl font-extrabold">{money(monthly)}</p>
          <dl className="mt-6 grid gap-3 font-semibold">
            <div className="flex justify-between border-b border-white/15 pb-2"><dt>{L(locale, "پیشکي", "Down payment")}</dt><dd className="font-extrabold">{money(down)}</dd></div>
            <div className="flex justify-between border-b border-white/15 pb-2"><dt>{L(locale, "پور", "Loan amount")}</dt><dd className="font-extrabold">{money(loan)}</dd></div>
            <div className="flex justify-between"><dt>{L(locale, "ټول تادیه", "Total paid")}</dt><dd className="font-extrabold">{money(total)}</dd></div>
          </dl>
          <p className="mt-5 text-sm font-semibold text-brand-100">{L(locale, "دا یوازې اټکل دی. اصلي شرایط له بانک یا پلورونکي سره وټاکئ.", "This is an estimate only. Confirm real terms with the bank or seller.")}</p>
        </section>
      </div>
    </div>
  );
}

/** Compare up to 3 properties side by side. */
export function CompareClient({ locale }: { locale: Locale }) {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<Property[]>([]);
  useEffect(() => {
    const sync = () => setIds(compareIds());
    sync(); window.addEventListener("ap-compare", sync);
    fetchProperties().then(({ items: all }) => setItems(all));
    return () => window.removeEventListener("ap-compare", sync);
  }, []);
  const chosen = ids.map((id) => items.find((p) => p.id === id)).filter(Boolean) as Property[];
  const rows: [string, (p: Property) => string][] = [
    [L(locale, "بیه", "Price"), (p) => fmtPrice(p, locale)],
    [L(locale, "ډول", "Type"), (p) => p.property_type],
    [L(locale, "کرایه/خرڅلاو", "Rent/Sale"), (p) => (p.listing_type === "rent" ? L(locale, "کرایه", "Rent") : L(locale, "خرڅلاو", "Sale"))],
    [L(locale, "کوټې", "Bedrooms"), (p) => String(p.bedrooms)],
    [L(locale, "تشنابونه", "Bathrooms"), (p) => String(p.bathrooms)],
    [L(locale, "مساحت", "Area"), (p) => `${p.area_m2} m²`],
    [L(locale, "پوړونه", "Floors"), (p) => String(p.floors)],
    [L(locale, "مبله", "Furnished"), (p) => (p.furnished ? "✓" : "—")],
    [L(locale, "ځای", "Location"), (p) => (locale === "ps" ? `${p.area}، ${p.province_ps}` : `${p.area}, ${p.province_en}`)],
    [L(locale, "اسانتیاوې", "Facilities"), (p) => String(p.facilities.length)],
    [L(locale, "لیدونکي", "Views"), (p) => String(p.views)],
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><GitCompareArrows className="text-brand-600" />{L(locale, "ملکونه پرتله کړه", "Compare properties")}</h1>
      {chosen.length === 0
        ? <div className="mt-6 rounded-3xl bg-white p-10 text-center">
            <p className="font-bold text-slate-600">{L(locale, "تر اوسه ملک نه دی ټاکل شوی. د ملک په کارت کې د پرتلې تڼۍ کېکاږه (تر 3 پورې).", "Nothing selected yet. Tap the compare button on a property card (up to 3).")}</p>
            <Link href={`/${locale}/properties`} className="mt-4 inline-block min-h-12 rounded-full bg-brand-600 px-7 py-3 font-extrabold text-white">{L(locale, "ملکونه وګوره", "Browse properties")}</Link></div>
        : <div className="mt-6 overflow-x-auto rounded-3xl bg-white ring-1 ring-slate-200">
            <table className="w-full min-w-[560px] text-start">
              <thead><tr className="border-b border-slate-100">
                <th className="p-4 text-start font-extrabold text-slate-500">{L(locale, "ځانګړنه", "Feature")}</th>
                {chosen.map((p) => (
                  <th key={p.id} className="min-w-44 p-4 align-top">
                    <Link href={`/${locale}/properties/${p.id}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.images[0] || "/app-icon/512"} alt="" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                      <span className="mt-2 block font-extrabold leading-6">{locale === "ps" ? p.title_ps : p.title_en}</span>
                    </Link>
                    <button onClick={() => toggleCompare(p.id)} className="mt-2 flex min-h-10 items-center gap-1 rounded-full bg-slate-100 px-3 text-sm font-extrabold text-red-600">
                      <X size={15} />{L(locale, "لرې کړه", "Remove")}</button>
                  </th>
                ))}
              </tr></thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-slate-50">
                    <td className="p-4 font-bold text-slate-500">{label}</td>
                    {chosen.map((p) => <td key={p.id} className="p-4 font-extrabold">{get(p)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
    </div>
  );
}

/** Saved searches with live match counts. */
export function SavedSearchesClient({ locale }: { locale: Locale }) {
  const { user } = useAuth();
  const [searches, setSearches] = useState<SavedSearch[] | null>(null);
  const [items, setItems] = useState<Property[]>([]);
  const load = () => fetchSavedSearches(user?.id).then(setSearches);
  useEffect(() => { void load(); fetchProperties().then(({ items: all }) => setItems(all)); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);
  const hrefOf = (c: Record<string, string>) => {
    const p = new URLSearchParams();
    Object.entries(c).forEach(([k, v]) => { if (v) p.set(k, v); });
    return `/${locale}/properties?${p}`;
  };
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Search className="text-brand-600" />{L(locale, "Save شوي لټونونه", "Saved searches")}</h1>
      <p className="mt-2 font-semibold text-slate-600">{L(locale, "کله چې نوی ملک ستا له لټون سره سم راشي، خبرتیا به درته راشي.", "You will be notified when a new property matches your search.")}</p>
      <div className="mt-6 grid gap-3">
        {searches === null ? <div className="h-24 animate-pulse rounded-3xl bg-white" />
          : searches.length === 0 ? <div className="rounded-3xl bg-white p-10 text-center">
              <p className="font-bold text-slate-600">{L(locale, "تر اوسه Save شوی لټون نشته.", "No saved searches yet.")}</p>
              <Link href={`/${locale}/properties`} className="mt-4 inline-block min-h-12 rounded-full bg-brand-600 px-7 py-3 font-extrabold text-white">{L(locale, "لټون وکړه", "Search now")}</Link></div>
          : searches.map((s) => {
              const count = items.filter((p) => matchesCriteria(p, s.criteria)).length;
              return <div key={s.id} className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
                <Link href={hrefOf(s.criteria)} className="min-w-0 flex-1">
                  <b className="block truncate">{s.name}</b>
                  <span className="text-sm font-bold text-brand-700">{count} {L(locale, "سم ملکونه", "matching properties")}</span>
                </Link>
                <button aria-label={L(locale, "ړنګ کړه", "Delete")} onClick={async () => { await deleteSavedSearch(user?.id, s.id); void load(); }}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600"><Trash2 size={19} /></button>
              </div>;
            })}
      </div>
    </div>
  );
}
