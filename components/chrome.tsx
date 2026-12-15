"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, Search, PlusCircle, Heart, User, Building2, Globe, Download, X, ShieldCheck, Phone, Mail, Bell, MessageCircle } from "lucide-react";
import { L, unreadCounts } from "@/lib/platform";
import { t } from "@/lib/i18n";
import { useAuth } from "@/lib/store";
import type { Locale } from "@/lib/types";

export function Logo({ locale }: { locale: Locale }) {
  return (
    <Link href={`/${locale}`} className="flex items-center gap-2 shrink-0" aria-label="ATAL PROPERTIES">
      <span className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white shadow"><Building2 size={22} /></span>
      <span className="leading-tight">
        <span className="block font-extrabold tracking-wide text-brand-900">ATAL</span>
        <span className="block text-[10px] font-bold tracking-[0.2em] text-brand-600">PROPERTIES</span>
      </span>
    </Link>
  );
}

export function Header({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const other: Locale = locale === "ps" ? "en" : "ps";
  const switchHref = pathname.replace(/^\/(ps|en)/, `/${other}`);
  const { user } = useAuth();
  const [counts, setCounts] = useState({ notifications: 0, messages: 0 });
  useEffect(() => {
    if (!user) return;
    const tick = () => unreadCounts(user.id).then(setCounts);
    tick(); const iv = setInterval(tick, 30000);
    return () => clearInterval(iv);
  }, [user]);
  const badge = (n: number) => n > 0 && (
    <span className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-extrabold text-white">{n > 9 ? "9+" : n}</span>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
        <Logo locale={locale} />
        <nav className="hidden items-center gap-5 font-semibold text-slate-700 md:flex">
          <Link href={`/${locale}`}>{t(locale, "home")}</Link>
          <Link href={`/${locale}/properties`}>{t(locale, "search")}</Link>
          <Link href={`/${locale}/add`}>{t(locale, "add")}</Link>
          <Link href={`/${locale}/favorites`}>{t(locale, "favorites")}</Link>
          <Link href={`/${locale}/agents`}>{L(locale, "ایجنټان", "Agents")}</Link>
          <Link href={`/${locale}/blog`}>{L(locale, "مقالې", "Blog")}</Link>
          <Link href={`/${locale}/pricing`}>{L(locale, "بیې", "Pricing")}</Link>
        </nav>
        <div className="flex items-center gap-2">
          {user && <>
            <Link href={`/${locale}/messages`} aria-label={L(locale, "پیغامونه", "Messages")}
              className="relative grid size-11 place-items-center rounded-full border border-slate-300 text-brand-700">
              <MessageCircle size={20} />{badge(counts.messages)}</Link>
            <Link href={`/${locale}/notifications`} aria-label={L(locale, "خبرتیاوې", "Notifications")}
              className="relative grid size-11 place-items-center rounded-full border border-slate-300 text-brand-700">
              <Bell size={20} />{badge(counts.notifications)}</Link>
          </>}
          <a href={switchHref} onClick={() => { document.cookie = `ap_locale=${other};path=/;max-age=31536000`; }}
            className="flex min-h-11 items-center gap-1 rounded-full border border-slate-300 px-3 font-bold text-brand-700">
            <Globe size={17} />{other === "ps" ? "پښتو" : "English"}
          </a>
          <Link href={user ? `/${locale}/profile` : `/${locale}/login`}
            className="flex min-h-11 items-center gap-1 rounded-full bg-brand-600 px-3 font-bold text-white sm:px-4">
            <User size={17} /><span className="hidden sm:inline">{user ? user.full_name.split(" ")[0] : t(locale, "login")}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

export function BottomNav({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const items = [
    { href: `/${locale}`, label: t(locale, "home"), icon: Home },
    { href: `/${locale}/properties`, label: t(locale, "search"), icon: Search },
    { href: `/${locale}/add`, label: t(locale, "add"), icon: PlusCircle },
    { href: `/${locale}/favorites`, label: t(locale, "favorites"), icon: Heart },
    { href: `/${locale}/profile`, label: t(locale, "profile"), icon: User },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/97 pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="Mobile">
      <div className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== `/${locale}` && pathname.startsWith(href));
          return (
            <Link key={href} href={href} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-bold ${active ? "text-brand-700" : "text-slate-500"}`}>
              <Icon size={22} /><span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Footer({ locale }: { locale: Locale }) {
  return (
    <footer className="mt-14 bg-brand-900 pb-24 pt-10 text-white md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-xl font-extrabold">ATAL PROPERTIES</p>
          <p className="mt-1 text-brand-100">{t(locale, "tagline")}</p>
          <p className="mt-4 flex items-start gap-2 text-sm text-brand-100"><ShieldCheck className="mt-0.5 shrink-0" size={18} />{t(locale, "safety")}</p>
        </div>
        <div className="flex flex-col gap-2 font-semibold">
          <Link href={`/${locale}/properties?listing=rent`}>{t(locale, "forRent")}</Link>
          <Link href={`/${locale}/properties?listing=sale`}>{t(locale, "forSale")}</Link>
          <Link href={`/${locale}/add`}>{t(locale, "add")}</Link>
          <Link href={`/${locale}/favorites`}>{t(locale, "favorites")}</Link>
          <Link href={`/${locale}/agents`}>{L(locale, "ایجنټان", "Agents")}</Link>
          <Link href={`/${locale}/blog`}>{L(locale, "مقالې", "Blog")}</Link>
          <Link href={`/${locale}/pricing`}>{L(locale, "بیې", "Pricing")}</Link>
          <Link href={`/${locale}/calculator`}>{L(locale, "د قسط حسابوونکی", "Calculator")}</Link>
          <Link href={`/${locale}/compare`}>{L(locale, "پرتله کړه", "Compare")}</Link>
          <Link href={`/${locale}/about`}>{L(locale, "زموږ په اړه", "About")}</Link>
          <Link href={`/${locale}/safety`}>{L(locale, "خوندیتوب", "Safety")}</Link>
          <Link href={`/${locale}/faq`}>{L(locale, "عامې پوښتنې", "FAQ")}</Link>
          <Link href={`/${locale}/terms`}>{L(locale, "شرایط", "Terms")}</Link>
          <Link href={`/${locale}/privacy`}>{L(locale, "محرمیت", "Privacy")}</Link>
        </div>
        <div>
          <p className="font-bold">{t(locale, "contactUs")}</p>
          <a className="mt-2 flex items-center gap-2" dir="ltr" href="https://wa.me/93766448069"><Phone size={17} />+93 766 448 069</a>
          <a className="mt-2 flex items-center gap-2" dir="ltr" href="mailto:ilhamuddinatal@gmail.com"><Mail size={17} />ilhamuddinatal@gmail.com</a>
        </div>
      </div>
      <p className="mx-auto mt-8 max-w-7xl px-4 text-sm text-brand-100 sm:px-6">© {new Date().getFullYear()} ATAL PROPERTIES — Ilhamuddin Atal. {t(locale, "rights")}</p>
    </footer>
  );
}

interface BeforeInstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
export function InstallBanner({ locale }: { locale: Locale }) {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    if (localStorage.getItem("ap_install_dismissed")) return;
    const handler = (e: Event) => { e.preventDefault(); setEvt(e as BeforeInstallPromptEvent); setHidden(false); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);
  if (hidden || !evt) return null;
  return (
    <div className="fixed inset-x-3 bottom-20 z-50 flex items-center gap-3 rounded-2xl bg-brand-900 p-3 text-white shadow-2xl md:bottom-6 md:start-auto md:max-w-sm">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white text-brand-700"><Building2 /></span>
      <p className="min-w-0 flex-1 font-bold">ATAL PROPERTIES<span className="block truncate text-sm font-normal text-brand-100">{t(locale, "tagline")}</span></p>
      <button className="flex min-h-11 items-center gap-1 rounded-full bg-white px-3 font-bold text-brand-800"
        onClick={async () => { await evt.prompt(); setHidden(true); }}>
        <Download size={17} />{t(locale, "install")}
      </button>
      <button aria-label="Close" className="grid size-11 place-items-center" onClick={() => { localStorage.setItem("ap_install_dismissed", "1"); setHidden(true); }}><X /></button>
    </div>
  );
}

export function useLocaleParam() {
  const pathname = usePathname();
  return (pathname.split("/")[1] === "en" ? "en" : "ps") as Locale;
}
export function BackHome({ locale }: { locale: Locale }) {
  const router = useRouter();
  return <button onClick={() => router.push(`/${locale}`)} className="font-bold text-brand-700">{t(locale, "home")}</button>;
}
