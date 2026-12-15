"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Building2, Users, Flag, MapPin, BadgeCheck } from "lucide-react";
import { t } from "@/lib/i18n";
import { provinces } from "@/lib/locations";
import { sampleProperties } from "@/lib/sample-data";
import { localListings, setStatusOverride, statusOverrides, fmtPrice } from "@/lib/data";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { useAuth } from "@/lib/store";
import type { Locale, Profile, Property } from "@/lib/types";

interface Report { id: string; reason: string; message?: string; property_ref?: string; status: string; created_at: string }
export function AdminClient({ locale }: { locale: Locale }) {
  const { user, loading, demo } = useAuth();
  const [tab, setTab] = useState("dashboard");
  const [props, setProps] = useState<Property[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [msg, setMsg] = useState("");
  const isAdmin = user && (user.role === "admin" || user.role === "super_admin");

  const load = useCallback(async () => {
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo")) {
      const [{ data: ps }, { data: us }, { data: rs }] = await Promise.all([
        sb.from("ap_properties").select("*").order("created_at", { ascending: false }).limit(200),
        sb.from("ap_profiles").select("*").order("created_at", { ascending: false }).limit(200),
        sb.from("ap_reports").select("*").order("created_at", { ascending: false }).limit(200),
      ]);
      setProps((ps ?? []).map((r) => ({ ...r, images: [], facilities: r.facilities ?? [] })) as Property[]);
      setUsers((us ?? []) as Profile[]); setReports((rs ?? []) as Report[]);
    } else {
      const o = statusOverrides();
      setProps([...localListings(), ...sampleProperties.map((p) => ({ ...p, status: (o[p.id] as Property["status"]) ?? p.status }))]);
      setUsers(user ? [user] : []);
      try { setReports(JSON.parse(localStorage.getItem("ap_reports") || "[]")); } catch { setReports([]); }
    }
  }, [user]);
  useEffect(() => { if (isAdmin) void load(); }, [isAdmin, load]);

  const setStatus = async (p: Property, status: Property["status"]) => {
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo") && !p.id.startsWith("sample-") && !p.id.startsWith("local-")) {
      const { error } = await sb.from("ap_properties").update({ status }).eq("id", p.id);
      if (error) { setMsg(error.message); return; }
    } else setStatusOverride(p.id, status);
    setProps((prev) => prev.map((x) => x.id === p.id ? { ...x, status } : x));
    setMsg("✓");
  };
  const toggleVerified = async (p: Property) => {
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo") && !p.id.startsWith("sample-")) await sb.from("ap_properties").update({ verified: !p.verified }).eq("id", p.id);
    setProps((prev) => prev.map((x) => x.id === p.id ? { ...x, verified: !x.verified } : x));
  };
  const resolveReport = async (r: Report) => {
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo")) await sb.from("ap_reports").update({ status: "resolved" }).eq("id", r.id);
    const next = reports.map((x) => x.id === r.id ? { ...x, status: "resolved" } : x);
    setReports(next); localStorage.setItem("ap_reports", JSON.stringify(next));
  };

  if (loading) return <p className="p-10 text-center font-bold">{t(locale, "loading")}</p>;
  if (!user) return <div className="mx-auto max-w-md px-4 pt-14 text-center"><p className="text-2xl font-extrabold">Admin</p>
    <Link href={`/${locale}/login`} className="mt-6 block rounded-full bg-brand-600 py-4 text-lg font-extrabold text-white">{t(locale, "login")}</Link></div>;
  if (!isAdmin) return <div className="mx-auto max-w-md px-4 pt-14 text-center"><p className="text-2xl font-extrabold">⛔ Access Denied</p>
    <p className="mt-2 font-semibold text-slate-600">{locale === "ps" ? "دا برخه یوازې د Admin لپاره ده." : "This section is for admin only."}</p></div>;

  const counts = { total: props.length, pending: props.filter((p) => p.status === "pending").length, active: props.filter((p) => p.status === "active").length, rent: props.filter((p) => p.listing_type === "rent").length, sale: props.filter((p) => p.listing_type === "sale").length, users: users.length, reports: reports.filter((r) => r.status === "open").length };
  const tabs = [
    { id: "dashboard", label: t(locale, "dashboard"), icon: LayoutDashboard },
    { id: "properties", label: t(locale, "totalProperties"), icon: Building2 },
    { id: "users", label: t(locale, "users"), icon: Users },
    { id: "reports", label: t(locale, "reports"), icon: Flag },
    { id: "locations", label: t(locale, "locations"), icon: MapPin },
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold">ATAL PROPERTIES — Admin</h1>
      {demo && <p className="mt-3 rounded-2xl bg-amber-50 p-4 font-semibold text-amber-900">{t(locale, "demoAuth")} {!supabaseConfigured && (locale === "ps" ? "د ډیمو Admin لپاره په ایمیل کې admin ولیکه." : "For demo admin, use an email containing 'admin'.")}</p>}
      {msg && <p className="mt-3 font-bold text-emerald-700">{msg}</p>}
      <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)} className={`flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full px-5 font-extrabold ${tab === id ? "bg-brand-600 text-white" : "bg-white ring-1 ring-slate-200"}`}><Icon size={19} />{label}</button>
        ))}
      </div>
      {tab === "dashboard" && <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[[t(locale, "totalProperties"), counts.total], [t(locale, "pending"), counts.pending], [t(locale, "active"), counts.active], [`${t(locale, "rent")} / ${t(locale, "sale")}`, `${counts.rent} / ${counts.sale}`], [t(locale, "users"), counts.users], [t(locale, "reports"), counts.reports], [t(locale, "provincesCount"), 34], [t(locale, "districtsCount"), 403]].map(([label, value]) => (
          <div key={String(label)} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200"><p className="text-3xl font-extrabold text-brand-700">{value}</p><p className="mt-1 font-bold text-slate-500">{label}</p></div>
        ))}
      </div>}
      {tab === "properties" && <div className="mt-6 grid gap-3">
        {props.map((p) => (
          <article key={p.id} className="flex flex-wrap items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
            <div className="min-w-0 flex-1">
              <Link href={`/${locale}/properties/${p.id}`} className="block truncate text-lg font-extrabold">{locale === "ps" ? p.title_ps : p.title_en}{p.is_sample ? ` (${t(locale, "sample")})` : ""}</Link>
              <p className="font-semibold text-slate-500">{fmtPrice(p, locale)} · {locale === "ps" ? p.province_ps : p.province_en} · {p.contact_name} · <span dir="ltr">{p.contact_phone}</span></p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 font-extrabold">{p.status}</span>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setStatus(p, "active")} className="min-h-11 rounded-full bg-emerald-600 px-4 font-extrabold text-white">{t(locale, "approve")}</button>
              <button onClick={() => setStatus(p, "rejected")} className="min-h-11 rounded-full bg-red-600 px-4 font-extrabold text-white">{t(locale, "reject")}</button>
              <button onClick={() => setStatus(p, "suspended")} className="min-h-11 rounded-full bg-amber-500 px-4 font-extrabold text-white">{t(locale, "suspend")}</button>
              <button onClick={() => toggleVerified(p)} className={`flex min-h-11 items-center gap-1 rounded-full px-4 font-extrabold ${p.verified ? "bg-emerald-100 text-emerald-800" : "bg-slate-100"}`}><BadgeCheck size={17} />{t(locale, "verified")}</button>
            </div>
          </article>
        ))}
        {!props.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "users" && <div className="mt-6 grid gap-3">
        {users.map((u) => <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div><p className="font-extrabold">{u.full_name}</p><p className="font-semibold text-slate-500" dir="ltr">{u.email} · {u.phone}</p></div>
          <span className="rounded-full bg-brand-50 px-3 py-1 font-extrabold text-brand-800">{u.role}</span></div>)}
        {!users.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "reports" && <div className="mt-6 grid gap-3">
        {reports.map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div className="min-w-0"><p className="font-extrabold">{r.reason} · {r.status}</p><p className="break-words font-semibold text-slate-500">{r.message || r.property_ref || ""}</p></div>
          {r.status === "open" && <button onClick={() => resolveReport(r)} className="min-h-11 rounded-full bg-emerald-600 px-5 font-extrabold text-white">✓</button>}
        </div>)}
        {!reports.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "locations" && <div className="mt-6 grid gap-3 md:grid-cols-2">
        {provinces.map((p) => (
          <details key={p.name_en} className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
            <summary className="cursor-pointer text-lg font-extrabold">{locale === "ps" ? p.name_ps : p.name_en}
              <span className="ms-2 text-sm font-bold text-slate-500">{locale === "ps" ? p.capital_ps : p.capital_en} · {p.districts.length} {t(locale, "districtsCount")}</span></summary>
            <p className="mt-2 leading-7 text-slate-600">{p.districts.map((d) => locale === "ps" ? d.name_ps : d.name_en).join("، ")}</p>
          </details>
        ))}
      </div>}
    </div>
  );
}
