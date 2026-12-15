"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { LayoutDashboard, Building2, Users, Flag, MapPin, BadgeCheck, Star, Newspaper, Settings, Trash2 } from "lucide-react";
import { L, isRealId, matchesCriteria, notify } from "@/lib/platform";
import type { BlogPost, Review } from "@/lib/types";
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
  const [blog, setBlog] = useState<BlogPost[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settingsText, setSettingsText] = useState("");
  const [blogForm, setBlogForm] = useState({ slug: "", title_ps: "", title_en: "", body_ps: "", body_en: "", cover_url: "" });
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
      try {
        const [{ data: bl }, { data: rv }, { data: st }] = await Promise.all([
          sb.from("ap_blog_posts").select("*").order("created_at", { ascending: false }).limit(50),
          sb.from("ap_reviews").select("*").order("created_at", { ascending: false }).limit(50),
          sb.from("ap_settings").select("*"),
        ]);
        if (bl) setBlog(bl as BlogPost[]);
        if (rv) setReviews(rv as Review[]);
        if (st) setSettingsText(JSON.stringify(Object.fromEntries(st.map((r) => [r.key, r.value])), null, 2));
      } catch { /* v2 tables not installed yet */ }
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
    if (isRealId(p.owner_id)) {
      if (status === "active") void notify(p.owner_id, "approved", "ستا ملک تایید او خپور شو 🎉", "Your property was approved and published 🎉", `/${locale}/properties/${p.id}`);
      if (status === "rejected") void notify(p.owner_id, "rejected", "ستا ملک رد شو. معلومات یې سم کړه.", "Your property was rejected. Please fix its details.", `/${locale}/profile`);
    }
    if (status === "active" && sb) {
      try {
        const { data: searches } = await sb.from("ap_saved_searches").select("user_id,criteria,name").limit(200);
        for (const sRow of searches ?? []) {
          if (sRow.user_id !== p.owner_id && matchesCriteria({ ...p, status }, sRow.criteria as Record<string, string>))
            void notify(sRow.user_id as string, "saved_search", "ستا له لټون سره سم نوی ملک راغی", "A new property matches your saved search", `/${locale}/properties/${p.id}`);
        }
      } catch { /* v2 not installed */ }
    }
  };
  const toggleVerified = async (p: Property) => {
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo") && !p.id.startsWith("sample-")) await sb.from("ap_properties").update({ verified: !p.verified }).eq("id", p.id);
    setProps((prev) => prev.map((x) => x.id === p.id ? { ...x, verified: !x.verified } : x));
  };
  const toggleFeatured = async (p: Property, days: number) => {
    const on = !(p.featured || p.is_featured);
    const patch = { featured: on, is_featured: on, featured_until: on ? new Date(Date.now() + days * 86400_000).toISOString() : null };
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo") && isRealId(p.id)) {
      let { error } = await sb.from("ap_properties").update(patch).eq("id", p.id);
      if (error && /is_featured|featured_until/.test(error.message))
        ({ error } = await sb.from("ap_properties").update({ featured: on }).eq("id", p.id));
      if (error) { setMsg(error.message); return; }
    }
    setProps((prev) => prev.map((x) => x.id === p.id ? { ...x, ...patch } : x));
    setMsg(on ? L(locale, `ځانګړی شو (${days} ورځې) ★`, `Featured for ${days} days ★`) : L(locale, "ځانګړی لرې شو.", "Featured removed."));
  };
  const saveBlog = async () => {
    const sb = getSupabase(); if (!sb || !blogForm.slug || !blogForm.title_ps) return;
    const { error } = await sb.from("ap_blog_posts").upsert({ ...blogForm, published: true }, { onConflict: "slug" });
    if (error) { setMsg(error.message); return; }
    setBlogForm({ slug: "", title_ps: "", title_en: "", body_ps: "", body_en: "", cover_url: "" });
    setMsg("✓"); void load();
  };
  const deleteBlog = async (b: BlogPost) => {
    const sb = getSupabase(); if (!sb) return;
    await sb.from("ap_blog_posts").delete().eq("id", b.id);
    setBlog((prev) => prev.filter((x) => x.id !== b.id));
  };
  const deleteReview = async (r: Review) => {
    const sb = getSupabase(); if (!sb) return;
    await sb.from("ap_reviews").delete().eq("id", r.id);
    setReviews((prev) => prev.filter((x) => x.id !== r.id));
  };
  const toggleUserVerified = async (u: Profile) => {
    const sb = getSupabase(); if (!sb) return;
    const { error } = await sb.from("ap_profiles").update({ verified: !u.verified }).eq("id", u.id);
    if (error) { setMsg(error.message); return; }
    setUsers((prev) => prev.map((x) => x.id === u.id ? { ...x, verified: !x.verified } : x));
  };
  const saveSettings = async () => {
    const sb = getSupabase(); if (!sb) return;
    try {
      const parsed = JSON.parse(settingsText) as Record<string, unknown>;
      for (const [key, value] of Object.entries(parsed))
        await sb.from("ap_settings").upsert({ key, value }, { onConflict: "key" });
      setMsg("✓");
    } catch { setMsg(L(locale, "JSON سم نه دی.", "Invalid JSON.")); }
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
    { id: "blog", label: L(locale, "مقالې", "Blog"), icon: Newspaper },
    { id: "reviews", label: L(locale, "نظرونه", "Reviews"), icon: Star },
    { id: "settings", label: L(locale, "تنظیمات", "Settings"), icon: Settings },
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
      {tab === "dashboard" && <>
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[[t(locale, "totalProperties"), counts.total], [t(locale, "pending"), counts.pending], [t(locale, "active"), counts.active], [`${t(locale, "rent")} / ${t(locale, "sale")}`, `${counts.rent} / ${counts.sale}`], [t(locale, "users"), counts.users], [t(locale, "reports"), counts.reports], [t(locale, "provincesCount"), 34], [t(locale, "districtsCount"), 403]].map(([label, value]) => (
          <div key={String(label)} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200"><p className="text-3xl font-extrabold text-brand-700">{value}</p><p className="mt-1 font-bold text-slate-500">{label}</p></div>
        ))}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {[
          { title: L(locale, "په ولایتونو کې ملکونه", "Listings by province"), rows: Object.entries(props.reduce<Record<string, number>>((a, p) => { a[locale === "ps" ? p.province_ps : p.province_en] = (a[locale === "ps" ? p.province_ps : p.province_en] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8) },
          { title: L(locale, "د ملک ډولونه", "By property type"), rows: Object.entries(props.reduce<Record<string, number>>((a, p) => { a[p.property_type] = (a[p.property_type] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 8) },
          { title: L(locale, "حالت", "By status"), rows: Object.entries(props.reduce<Record<string, number>>((a, p) => { a[p.status] = (a[p.status] ?? 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]) },
        ].map((chart) => (
          <section key={chart.title} className="rounded-3xl bg-white p-5 ring-1 ring-slate-200">
            <h2 className="mb-4 font-extrabold">{chart.title}</h2>
            {chart.rows.length === 0 ? <p className="font-semibold text-slate-400">—</p> : chart.rows.map(([label, value]) => (
              <div key={label} className="mb-2.5">
                <p className="mb-1 flex justify-between text-sm font-bold"><span className="truncate">{label}</span><span>{value}</span></p>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all"
                    style={{ width: `${Math.max(4, (value / Math.max(1, ...chart.rows.map((r) => r[1]))) * 100)}%` }} />
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
      <section className="mt-5 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <h2 className="mb-4 font-extrabold">{L(locale, "د کاروونکو وده (وروستي ۱۴ ورځې)", "User growth (last 14 days)")}</h2>
        <div className="flex h-32 items-end gap-1.5" dir="ltr">
          {Array.from({ length: 14 }, (_, i) => {
            const day = new Date(Date.now() - (13 - i) * 86400_000).toISOString().slice(0, 10);
            const value = users.filter((u) => (u.created_at ?? "").slice(0, 10) === day).length;
            const max = Math.max(1, ...Array.from({ length: 14 }, (_, j) =>
              users.filter((u) => (u.created_at ?? "").slice(0, 10) === new Date(Date.now() - (13 - j) * 86400_000).toISOString().slice(0, 10)).length));
            return <div key={day} title={`${day}: ${value}`} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-xs font-extrabold text-brand-700">{value || ""}</span>
              <div className="w-full rounded-t-xl bg-gradient-to-t from-brand-700 to-brand-500" style={{ height: `${Math.max(4, (value / max) * 100)}%` }} />
            </div>;
          })}
        </div>
      </section>
      </>}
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
              <button onClick={() => toggleFeatured(p, 7)} className={`flex min-h-11 items-center gap-1 rounded-full px-4 font-extrabold ${p.featured || p.is_featured ? "bg-amber-400 text-amber-950" : "bg-slate-100"}`}><Star size={17} />{L(locale, "ځانګړی ۷ ورځې", "Featured 7d")}</button>
              <button onClick={() => toggleFeatured(p, 30)} className="min-h-11 rounded-full bg-slate-100 px-4 font-extrabold">{L(locale, "۳۰ ورځې", "30d")}</button>
              <button onClick={() => toggleVerified(p)} className={`flex min-h-11 items-center gap-1 rounded-full px-4 font-extrabold ${p.verified ? "bg-emerald-100 text-emerald-800" : "bg-slate-100"}`}><BadgeCheck size={17} />{t(locale, "verified")}</button>
            </div>
          </article>
        ))}
        {!props.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "users" && <div className="mt-6 grid gap-3">
        {users.map((u) => <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div><p className="font-extrabold">{u.full_name}</p><p className="font-semibold text-slate-500" dir="ltr">{u.email} · {u.phone}</p></div>
          <span className="flex items-center gap-2">
            <span className="rounded-full bg-brand-50 px-3 py-1 font-extrabold text-brand-800">{u.role}</span>
            <button onClick={() => toggleUserVerified(u)} className={`flex min-h-11 items-center gap-1 rounded-full px-4 font-extrabold ${u.verified ? "bg-emerald-100 text-emerald-800" : "bg-slate-100"}`}>
              <BadgeCheck size={17} />{t(locale, "verified")}</button>
          </span></div>)}
        {!users.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "reports" && <div className="mt-6 grid gap-3">
        {reports.map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div className="min-w-0"><p className="font-extrabold">{r.reason} · {r.status}</p><p className="break-words font-semibold text-slate-500">{r.message || r.property_ref || ""}</p></div>
          {r.status === "open" && <button onClick={() => resolveReport(r)} className="min-h-11 rounded-full bg-emerald-600 px-5 font-extrabold text-white">✓</button>}
        </div>)}
        {!reports.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "blog" && <div className="mt-6 grid gap-5">
        <section className="grid gap-3 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="text-xl font-extrabold">{L(locale, "نوې مقاله", "New article")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input value={blogForm.slug} onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} dir="ltr" placeholder="slug (english-url)" className="min-h-12 rounded-2xl border border-slate-300 px-3 font-semibold" />
            <input value={blogForm.cover_url} onChange={(e) => setBlogForm({ ...blogForm, cover_url: e.target.value })} dir="ltr" placeholder="Cover image URL" className="min-h-12 rounded-2xl border border-slate-300 px-3 font-semibold" />
            <input value={blogForm.title_ps} onChange={(e) => setBlogForm({ ...blogForm, title_ps: e.target.value })} placeholder={L(locale, "سرلیک (پښتو)", "Title (Pashto)")} className="min-h-12 rounded-2xl border border-slate-300 px-3 font-semibold" />
            <input value={blogForm.title_en} onChange={(e) => setBlogForm({ ...blogForm, title_en: e.target.value })} dir="ltr" placeholder="Title (English)" className="min-h-12 rounded-2xl border border-slate-300 px-3 font-semibold" />
          </div>
          <textarea rows={5} value={blogForm.body_ps} onChange={(e) => setBlogForm({ ...blogForm, body_ps: e.target.value })} placeholder={L(locale, "متن (پښتو)", "Body (Pashto)")} className="rounded-2xl border border-slate-300 p-3 font-semibold" />
          <textarea rows={4} value={blogForm.body_en} onChange={(e) => setBlogForm({ ...blogForm, body_en: e.target.value })} dir="ltr" placeholder="Body (English)" className="rounded-2xl border border-slate-300 p-3 font-semibold" />
          <button onClick={saveBlog} className="min-h-14 rounded-full bg-brand-600 text-lg font-extrabold text-white">{L(locale, "مقاله خپره کړه", "Publish article")}</button>
        </section>
        {blog.map((b) => <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div className="min-w-0"><p className="truncate font-extrabold">{locale === "ps" ? b.title_ps : b.title_en}</p>
            <p className="text-sm font-semibold text-slate-500" dir="ltr">/blog/{b.slug}</p></div>
          <span className="flex gap-2">
            <button onClick={() => setBlogForm({ slug: b.slug, title_ps: b.title_ps, title_en: b.title_en, body_ps: b.body_ps, body_en: b.body_en, cover_url: b.cover_url ?? "" })}
              className="min-h-11 rounded-full bg-brand-50 px-4 font-extrabold text-brand-800">{L(locale, "سم کړه", "Edit")}</button>
            <button onClick={() => deleteBlog(b)} aria-label={t(locale, "delete")} className="grid size-11 place-items-center rounded-full bg-red-50 text-red-600"><Trash2 size={18} /></button>
          </span></div>)}
        {!blog.length && <p className="rounded-3xl bg-white p-8 text-center font-bold text-slate-500">{L(locale, "تر اوسه مقاله نشته (یا v2 جدولونه لا نه دي جوړ شوي).", "No articles yet (or v2 tables are not installed).")}</p>}
      </div>}
      {tab === "reviews" && <div className="mt-6 grid gap-3">
        {reviews.map((r) => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white p-4 ring-1 ring-slate-200">
          <div className="min-w-0"><p className="flex items-center gap-1 font-extrabold"><Star size={17} className="fill-amber-400 text-amber-400" />{r.rating}/5</p>
            <p className="break-words font-semibold text-slate-600">{r.comment_ps || r.comment_en || "—"}</p></div>
          <button onClick={() => deleteReview(r)} aria-label={t(locale, "delete")} className="grid size-11 place-items-center rounded-full bg-red-50 text-red-600"><Trash2 size={18} /></button>
        </div>)}
        {!reviews.length && <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-500">{t(locale, "noResults")}</p>}
      </div>}
      {tab === "settings" && <div className="mt-6 rounded-3xl bg-white p-5 ring-1 ring-slate-200">
        <h2 className="text-xl font-extrabold">{L(locale, "د ویب‌سایټ تنظیمات (JSON)", "Site settings (JSON)")}</h2>
        <textarea rows={14} value={settingsText} onChange={(e) => setSettingsText(e.target.value)} dir="ltr"
          className="mt-3 w-full rounded-2xl border border-slate-300 p-3 font-mono text-sm" />
        <button onClick={saveSettings} className="mt-3 min-h-14 rounded-full bg-brand-600 px-8 text-lg font-extrabold text-white">{L(locale, "Save کړه", "Save settings")}</button>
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
