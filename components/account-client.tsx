"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { localizeAuthError } from "@/lib/auth-errors";
import { t } from "@/lib/i18n";
import { useAuth } from "@/lib/store";
import { fetchProperties, localListings } from "@/lib/data";
import { getSupabase } from "@/lib/supabase";
import { PropertyCard, SkeletonCards } from "./property-card";
import type { Locale, Property, Role } from "@/lib/types";

const inputCls = "min-h-14 w-full min-w-0 rounded-2xl border border-slate-300 bg-white px-4 font-semibold";
export function AuthForm({ locale, mode }: { locale: Locale; mode: "login" | "register" }) {
  const { signIn, signUp, demo } = useAuth(); const router = useRouter(); const [resetDone, setResetDone] = useState(false);
  useEffect(() => { setResetDone(new URLSearchParams(window.location.search).get("reset") === "1"); }, []);
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [phone, setPhone] = useState("");
  const [password, setPassword] = useState(""); const [role, setRole] = useState<Role>("owner");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const error = mode === "login" ? await signIn(email, password) : await signUp(name, email, phone, password, role);
    setBusy(false);
    if (error) setErr(localizeAuthError(locale, error)); else router.push(`/${locale}/profile`);
  };
  return (
    <div className="mx-auto max-w-md px-4 pt-10">
      <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
        <h1 className="text-3xl font-extrabold">{mode === "login" ? t(locale, "login") : t(locale, "register")}</h1>
        <p className="mt-1 font-semibold text-brand-700">ATAL PROPERTIES — {t(locale, "tagline")}</p>
        {resetDone && <p className="mt-4 rounded-2xl bg-green-50 p-3 font-bold text-green-800">{t(locale, "passwordChanged")}</p>}
        {demo && <p className="mt-4 rounded-2xl bg-amber-50 p-3 font-semibold text-amber-900">{t(locale, "demoAuth")}</p>}
        <form onSubmit={submit} className="mt-6 grid gap-4">
          {mode === "register" && <>
            <label className="font-bold">{t(locale, "fullName")}<input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
            <label className="font-bold">{t(locale, "phone")}<input required value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" inputMode="tel" className={inputCls} placeholder="+93…" /></label>
            <label className="font-bold">{t(locale, "accountType")}<select value={role} onChange={(e) => setRole(e.target.value as Role)} className={inputCls}>
              <option value="user">{t(locale, "user")}</option><option value="owner">{t(locale, "ownerRole")}</option><option value="agent">{t(locale, "agent")}</option>
            </select></label>
          </>}
          <label className="font-bold">{t(locale, "email")}<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" className={inputCls} /></label>
          <label className="font-bold">{t(locale, "password")}<input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" className={inputCls} /></label>
          {err && <p className="rounded-2xl bg-red-50 p-3 font-bold text-red-700">{err}</p>}
          <button disabled={busy} className="min-h-14 rounded-full bg-brand-600 text-lg font-extrabold text-white disabled:opacity-50">
            {busy ? t(locale, "loading") : mode === "login" ? t(locale, "login") : t(locale, "register")}</button>
        </form>
        {mode === "login" && <p className="mt-4 text-center"><Link className="font-extrabold text-brand-700 underline" href={`/${locale}/forgot-password`}>{t(locale, "forgotPassword")}</Link></p>}
        <p className="mt-5 text-center font-semibold text-slate-600">
          {mode === "login" ? t(locale, "noAccount") : t(locale, "haveAccount")}{" "}
          <Link className="font-extrabold text-brand-700" href={`/${locale}/${mode === "login" ? "register" : "login"}`}>
            {mode === "login" ? t(locale, "register") : t(locale, "login")}</Link>
        </p>
      </div>
    </div>
  );
}

export function FavoritesClient({ locale }: { locale: Locale }) {
  const { favorites } = useAuth(); const [items, setItems] = useState<Property[] | null>(null);
  useEffect(() => { fetchProperties().then((r) => setItems(r.items)); }, []);
  const mine = (items ?? []).filter((p) => favorites.includes(p.id));
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold">❤️ {t(locale, "favorites")}</h1>
      <div className="mt-6">{!items ? <SkeletonCards /> : mine.length
        ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>
        : <div className="rounded-3xl bg-white p-10 text-center"><p className="text-lg font-bold text-slate-600">{t(locale, "noFavorites")}</p>
            <Link href={`/${locale}/properties`} className="mt-4 inline-block rounded-full bg-brand-600 px-7 py-3.5 font-extrabold text-white">{t(locale, "search")}</Link></div>}
      </div>
    </div>
  );
}

export function ProfileClient({ locale }: { locale: Locale }) {
  const { user, loading, signOut, demo, refreshUser } = useAuth(); const router = useRouter();
  const [mine, setMine] = useState<Property[] | null>(null);
  const [retried, setRetried] = useState(false);
  // If we land here looking logged out, re-check the auth session (and create
  // a missing ap_profiles row) once before showing the logged-out view.
  useEffect(() => {
    if (!loading && !user && !retried) {
      setRetried(true);
      void refreshUser();
    }
  }, [loading, user, retried, refreshUser]);
  useEffect(() => {
    if (!user) return;
    const sb = getSupabase();
    if (sb && !user.id.startsWith("demo")) {
      sb.from("ap_properties").select("*").eq("owner_id", user.id).order("created_at", { ascending: false })
        .then(({ data }) => setMine((data ?? []).map((r) => ({ ...r, images: [], facilities: r.facilities ?? [] })) as Property[]));
    } else setMine(localListings());
  }, [user]);
  if (loading) return <p className="p-10 text-center font-bold">{t(locale, "loading")}</p>;
  if (!user) return (
    <div className="mx-auto max-w-md px-4 pt-14 text-center">
      <p className="text-2xl font-extrabold">{t(locale, "welcome")} — ATAL PROPERTIES</p>
      <Link href={`/${locale}/login`} className="mt-6 block min-h-14 rounded-full bg-brand-600 py-4 text-lg font-extrabold text-white">{t(locale, "login")}</Link>
      <Link href={`/${locale}/register`} className="mt-3 block min-h-14 rounded-full bg-white py-4 text-lg font-extrabold text-brand-700 ring-2 ring-brand-600">{t(locale, "register")}</Link>
    </div>
  );
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-white p-6 ring-1 ring-slate-200">
        <div>
          <h1 className="text-2xl font-extrabold">{user.full_name}</h1>
          <p className="font-semibold text-slate-500" dir="ltr">{user.email}{user.phone ? ` · ${user.phone}` : ""}</p>
          <p className="mt-1 inline-block rounded-full bg-brand-50 px-3 py-1 font-extrabold text-brand-800">
            {user.role === "admin" || user.role === "super_admin" ? t(locale, "admin") : user.role === "agent" ? t(locale, "agent") : user.role === "owner" ? t(locale, "ownerRole") : t(locale, "user")}
            {demo ? " · Demo" : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(user.role === "admin" || user.role === "super_admin") && <Link href={`/${locale}/admin`} className="flex min-h-12 items-center rounded-full bg-brand-900 px-5 font-extrabold text-white">{t(locale, "dashboard")}</Link>}
          <Link href={`/${locale}/add`} className="flex min-h-12 items-center rounded-full bg-brand-600 px-5 font-extrabold text-white">{t(locale, "add")}</Link>
          <button onClick={async () => { await signOut(); router.push(`/${locale}`); }} className="min-h-12 rounded-full bg-slate-100 px-5 font-extrabold">{t(locale, "logout")}</button>
        </div>
      </div>
      <h2 className="mt-8 text-2xl font-extrabold">{t(locale, "myProperties")}</h2>
      <div className="mt-4">{!mine ? <SkeletonCards /> : mine.length
        ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map((p) => (
            <div key={p.id}><span className="mb-2 inline-block rounded-full bg-amber-100 px-3 py-1 font-extrabold text-amber-900">{t(locale, (p.status === "active" ? "active" : p.status === "rejected" ? "rejected" : p.status === "suspended" ? "suspended" : "pending") as never)}</span>
            <PropertyCard p={p} locale={locale} /></div>))}</div>
        : <p className="rounded-3xl bg-white p-10 text-center font-bold text-slate-600">{t(locale, "noResults")}</p>}
      </div>
    </div>
  );
}

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const [email, setEmail] = useState(""); const [err, setErr] = useState("");
  const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    const sb = getSupabase();
    if (!sb) { setBusy(false); setErr(t(locale, "demoAuth")); return; }
    const base = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${base}/${locale}/reset-password` });
    setBusy(false);
    if (error) setErr(localizeAuthError(locale, error.message)); else setSent(true);
  };
  return (
    <div className="mx-auto max-w-md px-4 pt-10"><div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
      <h1 className="text-3xl font-extrabold">{t(locale, "forgotTitle")}</h1>
      <p className="mt-2 font-semibold text-slate-600">{t(locale, "forgotHelp")}</p>
      {sent ? <p className="mt-6 rounded-2xl bg-green-50 p-4 font-bold text-green-800">{t(locale, "resetEmailSent")}</p>
      : <form onSubmit={submit} className="mt-6 grid gap-4">
          <label className="font-bold">{t(locale, "email")}<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" className={inputCls} /></label>
          {err && <p className="rounded-2xl bg-red-50 p-3 font-bold text-red-700">{err}</p>}
          <button disabled={busy} className="min-h-14 rounded-full bg-brand-600 text-lg font-extrabold text-white disabled:opacity-50">{busy ? t(locale, "loading") : t(locale, "sendResetLink")}</button>
        </form>}
      <p className="mt-5 text-center"><Link className="font-extrabold text-brand-700" href={`/${locale}/login`}>{t(locale, "backToLogin")}</Link></p>
    </div></div>
  );
}

export function ResetPasswordForm({ locale }: { locale: Locale }) {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) { setReady(false); return; }
    let done = false;
    const finish = (ok: boolean) => { if (!done) { done = true; setReady(ok); } };
    (async () => {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      if (code) {
        const { error } = await sb.auth.exchangeCodeForSession(code);
        if (!error) return finish(true);
      }
      const { data } = await sb.auth.getSession();
      if (data.session) return finish(true);
      const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
        if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session) { sub.subscription.unsubscribe(); finish(true); }
      });
      setTimeout(() => { sub.subscription.unsubscribe(); finish(false); }, 4000);
    })();
  }, []);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (password.length < 6) return setErr(t(locale, "passwordTooShort"));
    if (password !== confirm) return setErr(t(locale, "passwordsNoMatch"));
    const sb = getSupabase(); if (!sb) return setErr(t(locale, "demoAuth"));
    setBusy(true);
    const { error } = await sb.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(localizeAuthError(locale, error.message));
    else { await sb.auth.signOut(); router.push(`/${locale}/login?reset=1`); }
  };
  return (
    <div className="mx-auto max-w-md px-4 pt-10"><div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
      <h1 className="text-3xl font-extrabold">{t(locale, "forgotTitle")}</h1>
      {ready === null && <p className="mt-6 font-bold text-slate-600">{t(locale, "loading")}</p>}
      {ready === false && <>
        <p className="mt-6 rounded-2xl bg-red-50 p-4 font-bold text-red-700">{t(locale, "resetLinkExpired")}</p>
        <Link href={`/${locale}/forgot-password`} className="mt-4 block min-h-14 rounded-full bg-brand-600 py-4 text-center text-lg font-extrabold text-white">{t(locale, "sendResetLink")}</Link>
      </>}
      {ready === true && <form onSubmit={submit} className="mt-6 grid gap-4">
        <label className="font-bold">{t(locale, "newPassword")}<input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" className={inputCls} /></label>
        <label className="font-bold">{t(locale, "confirmPassword")}<input required type="password" minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} dir="ltr" className={inputCls} /></label>
        {err && <p className="rounded-2xl bg-red-50 p-3 font-bold text-red-700">{err}</p>}
        <button disabled={busy} className="min-h-14 rounded-full bg-brand-600 text-lg font-extrabold text-white disabled:opacity-50">{busy ? t(locale, "loading") : t(locale, "saveNewPassword")}</button>
      </form>}
    </div></div>
  );
}
