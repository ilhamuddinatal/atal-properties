"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BadgeCheck, Building2, MapPin, Phone, Star, Users } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { L, avgRating, fetchReviews } from "@/lib/platform";
import { fetchProperties } from "@/lib/data";
import { useAuth } from "@/lib/store";
import { PropertyCard } from "./property-card";
import { ReviewsSection } from "./reviews";
import type { Locale, Profile, Property } from "@/lib/types";

async function fetchAgents(): Promise<Profile[]> {
  const sb = getSupabase(); if (!sb) return [];
  try {
    const { data, error } = await sb.from("ap_profiles").select("*").eq("role", "agent").order("verified", { ascending: false }).limit(100);
    return error ? [] : ((data ?? []) as Profile[]);
  } catch { return []; }
}

export function AgentsClient({ locale }: { locale: Locale }) {
  const [agents, setAgents] = useState<Profile[] | null>(null);
  const [ratings, setRatings] = useState<Record<string, { avg: number; count: number }>>({});
  useEffect(() => {
    fetchAgents().then(async (list) => {
      setAgents(list);
      const entries = await Promise.all(list.slice(0, 30).map(async (a) => {
        const rs = await fetchReviews(a.id);
        return [a.id, { avg: avgRating(rs), count: rs.length }] as const;
      }));
      setRatings(Object.fromEntries(entries));
    });
  }, []);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-3xl font-extrabold"><Users className="text-brand-600" />{L(locale, "ایجنټان", "Agents")}</h1>
        <Link href={`/${locale}/agents/join`} className="flex min-h-12 items-center rounded-full bg-brand-600 px-5 font-extrabold text-white">{L(locale, "ایجنټ شه", "Become an agent")}</Link>
      </div>
      <p className="mt-2 font-semibold text-slate-600">{L(locale, "باوري ایجنټان چې ستاسو په سیمه کې ملکونه لري.", "Trusted agents with properties in your area.")}</p>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {agents === null ? [1, 2, 3].map((i) => <div key={i} className="h-44 animate-pulse rounded-3xl bg-white" />)
          : agents.length === 0 ? <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-600 sm:col-span-2 lg:col-span-3">
              {L(locale, "تر اوسه ایجنټ نشته. لومړی ایجنټ ته شه!", "No agents yet. Be the first agent!")}</p>
          : agents.map((a) => (
            <Link key={a.id} href={`/${locale}/agents/${a.id}`} className="fade-up rounded-3xl bg-white p-5 ring-1 ring-slate-200 transition hover:shadow-lg">
              <div className="flex items-center gap-3">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-900 text-xl font-extrabold text-white">{a.full_name.slice(0, 1) || "A"}</span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-lg font-extrabold">{a.full_name}{a.verified && <BadgeCheck className="shrink-0 text-emerald-600" size={19} />}</p>
                  <p className="flex items-center gap-1 truncate font-semibold text-slate-500"><Building2 size={15} />{a.agency_name || a.company_name || L(locale, "خپلواک ایجنټ", "Independent agent")}</p>
                </div>
              </div>
              {ratings[a.id]?.count > 0 && <p className="mt-3 flex items-center gap-1 font-extrabold text-amber-600">
                <Star size={17} className="fill-amber-400 text-amber-400" />{ratings[a.id].avg.toFixed(1)} ({ratings[a.id].count})</p>}
              {(a.service_areas?.length ?? 0) > 0 && <p className="mt-2 flex items-center gap-1 truncate font-semibold text-slate-600">
                <MapPin size={16} className="shrink-0 text-brand-600" />{a.service_areas!.join("، ")}</p>}
            </Link>
          ))}
      </div>
    </div>
  );
}

export function AgentDetail({ locale, id }: { locale: Locale; id: string }) {
  const [agent, setAgent] = useState<Profile | null | undefined>(undefined);
  const [items, setItems] = useState<Property[]>([]);
  useEffect(() => {
    (async () => {
      const sb = getSupabase();
      if (sb) {
        try {
          const { data } = await sb.from("ap_profiles").select("*").eq("id", id).maybeSingle();
          setAgent((data as Profile) ?? null);
        } catch { setAgent(null); }
      } else setAgent(null);
      const { items: all } = await fetchProperties();
      setItems(all.filter((p) => p.owner_id === id));
    })();
  }, [id]);
  if (agent === undefined) return <div className="mx-auto max-w-5xl px-4 pt-8"><div className="h-48 animate-pulse rounded-3xl bg-white" /></div>;
  if (!agent) return <p className="p-14 text-center text-xl font-bold">{L(locale, "ایجنټ ونه موندل شو.", "Agent not found.")}</p>;
  const wa = `https://wa.me/${(agent.whatsapp || agent.phone || "").replace(/\D/g, "")}`;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-center gap-4">
          <span className="grid size-20 place-items-center rounded-3xl bg-white/15 text-3xl font-extrabold backdrop-blur">{agent.full_name.slice(0, 1)}</span>
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-2 text-3xl font-extrabold">{agent.full_name}{agent.verified && <BadgeCheck className="text-emerald-300" />}</h1>
            <p className="font-semibold text-brand-100">{agent.agency_name || agent.company_name || L(locale, "خپلواک ایجنټ", "Independent agent")}
              {agent.license_no ? ` · ${L(locale, "جواز", "License")}: ${agent.license_no}` : ""}</p>
            {(agent.service_areas?.length ?? 0) > 0 && <p className="mt-1 flex items-center gap-1 font-semibold text-brand-100"><MapPin size={16} />{agent.service_areas!.join("، ")}</p>}
          </div>
          <div className="flex gap-2">
            {agent.phone && <a href={`tel:${agent.phone}`} className="flex min-h-12 items-center gap-2 rounded-full bg-white px-5 font-extrabold text-brand-800"><Phone size={18} />{L(locale, "زنګ", "Call")}</a>}
            {(agent.whatsapp || agent.phone) && <a href={wa} target="_blank" rel="noreferrer" className="flex min-h-12 items-center rounded-full bg-emerald-500 px-5 font-extrabold text-white">WhatsApp</a>}
          </div>
        </div>
        {agent.bio && <p className="mt-4 max-w-3xl leading-8 text-brand-50">{agent.bio}</p>}
      </section>
      <h2 className="mt-8 text-2xl font-extrabold">{L(locale, "د ایجنټ ملکونه", "Agent listings")} ({items.length})</h2>
      {items.length
        ? <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{items.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>
        : <p className="mt-4 rounded-3xl bg-white p-10 text-center font-bold text-slate-600">{L(locale, "تر اوسه فعال ملک نشته.", "No active listings yet.")}</p>}
      <ReviewsSection locale={locale} targetId={agent.id} targetName={agent.full_name} />
    </div>
  );
}

export function BecomeAgent({ locale }: { locale: Locale }) {
  const { user, loading, refreshUser } = useAuth();
  const router = useRouter();
  const [agency, setAgency] = useState(""); const [license, setLicense] = useState("");
  const [areas, setAreas] = useState(""); const [bio, setBio] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const inputCls = "min-h-12 w-full min-w-0 rounded-2xl border border-slate-300 bg-white px-3 font-semibold";
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = getSupabase(); if (!sb || !user) return;
    setBusy(true);
    const { error } = await sb.from("ap_profiles").update({
      role: "agent", agency_name: agency, license_no: license, bio,
      service_areas: areas.split(/[،,]/).map((s) => s.trim()).filter(Boolean),
    }).eq("id", user.id);
    setBusy(false);
    if (error) setMsg(L(locale, "ستونزه رامنځته شوه. بیا هڅه وکړه.", "Something went wrong. Please try again."));
    else { await refreshUser(); router.push(`/${locale}/agents/${user.id}`); }
  };
  if (loading) return <p className="p-10 text-center font-bold">{L(locale, "بارېږي…", "Loading…")}</p>;
  if (!user) return <div className="mx-auto max-w-md px-4 pt-14 text-center">
    <p className="text-2xl font-extrabold">{L(locale, "ایجنټ شه", "Become an agent")}</p>
    <Link href={`/${locale}/register`} className="mt-6 block min-h-14 rounded-full bg-brand-600 py-4 text-lg font-extrabold text-white">{L(locale, "اکاونټ جوړ کړه", "Create account")}</Link></div>;
  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold">{L(locale, "ایجنټ شه", "Become an agent")}</h1>
      <p className="mt-2 font-semibold text-slate-600">{L(locale, "خپل دفتر، سیمې او معلومات ولیکه. ستا پاڼه به په ایجنټانو کې ښکاره شي.", "Add your agency, areas and details. Your page will appear in the agents directory.")}</p>
      <form onSubmit={submit} className="mt-6 grid gap-4 rounded-3xl bg-white p-6 ring-1 ring-slate-200">
        <label className="font-bold">{L(locale, "د دفتر / شرکت نوم", "Agency / company name")}<input value={agency} onChange={(e) => setAgency(e.target.value)} className={inputCls} /></label>
        <label className="font-bold">{L(locale, "د جواز شمېره (که وي)", "License number (optional)")}<input value={license} onChange={(e) => setLicense(e.target.value)} dir="ltr" className={inputCls} /></label>
        <label className="font-bold">{L(locale, "د کار سیمې (په کاما جلا کړه)", "Service areas (comma separated)")}<input value={areas} onChange={(e) => setAreas(e.target.value)} className={inputCls} placeholder={L(locale, "کابل، خیرخانه، جلال اباد", "Kabul, Khair Khana, Jalalabad")} /></label>
        <label className="font-bold">{L(locale, "ستا په اړه", "About you")}<textarea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-2xl border border-slate-300 p-3 font-semibold" /></label>
        {msg && <p className="rounded-2xl bg-red-50 p-3 font-bold text-red-700">{msg}</p>}
        <button disabled={busy} className="min-h-14 rounded-full bg-brand-600 text-lg font-extrabold text-white disabled:opacity-50">
          {busy ? L(locale, "بارېږي…", "Loading…") : L(locale, "ایجنټ شه", "Become an agent")}</button>
      </form>
    </div>
  );
}
