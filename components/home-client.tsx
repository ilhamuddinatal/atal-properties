"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Search, Home, Building, Castle, Store, Briefcase, LandPlot, Warehouse, KeyRound, Tag, ShieldCheck, MessageCircle, PlusCircle, MapPin, Users, Newspaper, Download, Star, BadgeCheck, Calculator } from "lucide-react";
import { L, fetchBlog, fmtNum, recentIds } from "@/lib/platform";
import { getSupabase } from "@/lib/supabase";
import { Stars } from "./reviews";
import { Particles } from "./effects";
import type { BlogPost, Profile, Review } from "@/lib/types";

function Counter({ value, locale }: { value: number; locale: Locale }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / 1200);
      setN(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [value]);
  return <>{fmtNum(n, locale)}</>;
}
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
  const [slide, setSlide] = useState(0);
  const [agents, setAgents] = useState<Profile[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [recent, setRecent] = useState<Property[]>([]);
  useEffect(() => {
    fetchProperties().then((r) => {
      setItems(r.items); setSample(r.usingSample);
      const ids = recentIds();
      setRecent(ids.map((id) => r.items.find((p) => p.id === id)).filter(Boolean) as Property[]);
    });
    fetchBlog().then((b) => setPosts(b.slice(0, 3)));
    const sb = getSupabase();
    if (sb) {
      sb.from("ap_profiles").select("*").eq("role", "agent").order("verified", { ascending: false }).limit(3)
        .then(({ data, error }) => { if (!error && data) setAgents(data as Profile[]); });
      // Testimonials: ONLY real reviews from the database; hidden when none.
      sb.from("ap_reviews").select("*").gte("rating", 4).order("created_at", { ascending: false }).limit(3)
        .then(({ data, error }) => { if (!error && data) setReviews(data as Review[]); });
    }
  }, []);
  const slides = (items ?? []).filter((p) => p.images[0]).slice(0, 5);
  useEffect(() => {
    if (slides.length < 2) return;
    const iv = setInterval(() => setSlide((v) => (v + 1) % slides.length), 4500);
    return () => clearInterval(iv);
  }, [slides.length]);
  const go = () => {
    const p = new URLSearchParams();
    if (q) p.set("q", q); if (province) p.set("province", province); if (listing) p.set("listing", listing);
    router.push(`/${locale}/properties?${p}`);
  };
  const featured = (items ?? []).filter((p) => p.featured || p.is_featured).slice(0, 3);
  const latest = (items ?? []).slice(0, 6);
  return (
    <>
      <section className="hero-anim relative overflow-hidden text-white">
        {slides.map((p, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={p.id} src={p.images[0]} alt="" aria-hidden
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === slide % Math.max(1, slides.length) ? "opacity-25" : "opacity-0"}`} />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-[#05080f]/70 via-[#0a1836]/45 to-[#05080f]" />
        <div aria-hidden className="orb -top-20 start-[8%] size-80 bg-blue-600/35" />
        <div aria-hidden className="orb top-24 end-[4%] size-72 bg-cyan-400/25" style={{ animationDelay: "-4s" }} />
        <div aria-hidden className="orb -bottom-24 start-[38%] size-64 bg-amber-500/20" style={{ animationDelay: "-8s" }} />
        <Particles className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_20%_20%,white,transparent_35%),radial-gradient(circle_at_85%_10%,#f59e0b,transparent_30%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-12 sm:px-6 md:pt-20">
          <h1 className="fade-up grad-text max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">{t(locale, "tagline")}</h1>
          <p className="mt-3 max-w-2xl text-lg text-sky-100/90">ATAL PROPERTIES — {locale === "ps" ? "په ټول افغانستان کې کور، اپارتمان، دوکان او ځمکه د کرایې او خرڅلاو لپاره." : "Houses, apartments, shops and land for rent and sale across Afghanistan."}</p>
          <div className="glass-strong spotlight mt-7 rounded-3xl p-3">
            <div className="mb-3 grid grid-cols-3 gap-2" role="tablist" aria-label="Listing type">
              {[{ v: "", l: t(locale, "all") }, { v: "rent", l: t(locale, "rent") }, { v: "sale", l: t(locale, "sale") }].map((o) => (
                <button key={o.v} onClick={() => setListing(o.v)} className={`min-h-12 rounded-2xl font-extrabold ${listing === o.v ? "btn-grad text-white" : "bg-white/[0.06] text-slate-200"}`}>{o.l}</button>
              ))}
            </div>
            <div className="grid gap-2 md:grid-cols-[1fr_240px_auto]">
              <label className="flex min-h-14 items-center gap-2 rounded-2xl border border-white/10 px-3">
                <Search className="shrink-0 text-slate-400" />
                <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && go()}
                  placeholder={t(locale, "searchPlaceholder")} className="min-w-0 flex-1 bg-transparent text-white outline-none" />
              </label>
              <select value={province} onChange={(e) => setProvince(e.target.value)} className="min-h-14 rounded-2xl border border-white/10 px-3 font-semibold text-slate-100" aria-label={t(locale, "province")}>
                <option value="">{t(locale, "allProvinces")}</option>
                {provinces.map((p) => <option key={p.name_en} value={p.name_en}>{locale === "ps" ? p.name_ps : p.name_en}</option>)}
              </select>
              <button onClick={go} className="magnetic flex min-h-14 items-center justify-center gap-2 rounded-2xl btn-gold px-7 text-lg font-extrabold text-white">
                <Search />{t(locale, "search")}
              </button>
            </div>
          </div>
          <div className="no-scrollbar mt-6 flex gap-3 overflow-x-auto pb-1">
            {cats.map(({ key, label, icon: Icon, href }) => (
              <Link key={key} href={`/${locale}/${href}`} className="spotlight flex min-w-20 flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-3 font-bold backdrop-blur transition hover:-translate-y-1 hover:border-cyan-400/40 hover:bg-cyan-400/15 hover:text-cyan-200">
                <Icon size={24} />{t(locale, label)}
              </Link>
            ))}
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
            {[
              { v: items?.length ?? 0, l: L(locale, "ملکونه", "Properties") },
              { v: 34, l: L(locale, "ولایتونه", "Provinces") },
              { v: 403, l: L(locale, "ولسوالۍ", "Districts") },
              { v: (items ?? []).reduce((a, p) => a + p.views, 0), l: L(locale, "لیدونکي", "Views") },
            ].map((st) => (
              <div key={st.l} className="spotlight rounded-3xl border border-white/10 bg-white/[0.05] px-3 py-4 backdrop-blur">
                <dd className="grad-text text-3xl font-extrabold"><Counter value={st.v} locale={locale} /></dd>
                <dt className="font-bold text-sky-100/90">{st.l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div aria-hidden className="relative overflow-hidden border-y border-cyan-400/15 bg-[#04060d]/80 py-3 [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
        <div className="marquee-track gap-8 pe-8">
          {[0, 1].map((k) => (
            <span key={k} className="flex shrink-0 items-center gap-8">
              {provinces.map((p) => <span key={p.name_en} className="flex items-center gap-8 whitespace-nowrap font-extrabold text-slate-400">{locale === "ps" ? p.name_ps : p.name_en}<span className="text-cyan-400">◆</span></span>)}
            </span>
          ))}
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {sample && items && <p className="mt-6 rounded-2xl bg-amber-500/10 px-4 py-3 font-semibold text-amber-200 ring-1 ring-amber-400/30">⚠️ {t(locale, "demoNote")}</p>}
        <section className="mt-10">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-extrabold text-white">{t(locale, "featured")}</h2>
            <Link className="font-bold text-cyan-300" href={`/${locale}/properties`}>{t(locale, "viewAll")}</Link>
          </div>
          {!items ? <SkeletonCards /> : featured.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{featured.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div> : <p className="rounded-3xl glass p-8 text-center font-semibold text-slate-400">{t(locale, "noResults")}</p>}
        </section>
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-extrabold text-white">{t(locale, "latest")}</h2>
          {!items ? <SkeletonCards /> : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{latest.map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>}
        </section>

        <section className="mt-14 rounded-3xl glass p-6 shadow-lg shadow-black/30 ring-1 ring-white/10 sm:p-8">
          <h2 className="text-2xl font-extrabold">{t(locale, "howTitle")}</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {[{ icon: Search, h: t(locale, "how1"), d: t(locale, "how1d") }, { icon: MessageCircle, h: t(locale, "how2"), d: t(locale, "how2d") }, { icon: PlusCircle, h: t(locale, "how3"), d: t(locale, "how3d") }].map(({ icon: Icon, h, d }, i) => (
              <div key={h} className="rounded-3xl bg-cyan-400/10 p-5">
                <span className="grid size-12 place-items-center rounded-2xl btn-grad text-white"><Icon /></span>
                <p className="mt-3 text-lg font-extrabold">{i + 1}. {h}</p><p className="mt-1 text-slate-300">{d}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-emerald-500/10 p-4 font-semibold text-emerald-300"><ShieldCheck className="mt-0.5 shrink-0" />{t(locale, "safety")}</p>
        </section>

        <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-extrabold"><MapPin className="text-cyan-400" />{t(locale, "browseProvinces")}</h2>
          <div className="flex flex-wrap gap-2">
            {provinces.map((p) => (
              <Link key={p.name_en} href={`/${locale}/properties?province=${encodeURIComponent(p.name_en)}`}
                className="rounded-full glass px-4 py-2.5 font-bold text-slate-200 ring-1 ring-white/10 transition hover:bg-cyan-400/10 hover:text-cyan-200">
                {locale === "ps" ? p.name_ps : p.name_en}
                <span className="ms-1.5 rounded-full bg-cyan-400/10 px-2 py-0.5 text-xs font-extrabold text-cyan-300">
                  {(items ?? []).filter((x) => x.province_en === p.name_en).length}</span>
              </Link>
            ))}
          </div>
        </section>

        {recent.length > 0 && <section className="mt-12">
          <h2 className="mb-4 text-2xl font-extrabold">{L(locale, "وروستي لیدل شوي", "Recently viewed")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{recent.slice(0, 3).map((p) => <PropertyCard key={p.id} p={p} locale={locale} />)}</div>
        </section>}

        {agents.length > 0 && <section className="mt-12">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold"><Users className="text-cyan-400" />{L(locale, "ځانګړي ایجنټان", "Featured agents")}</h2>
            <Link className="font-bold text-cyan-300" href={`/${locale}/agents`}>{t(locale, "viewAll")}</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {agents.map((a) => (
              <Link key={a.id} href={`/${locale}/agents/${a.id}`} className="rounded-3xl glass p-5 ring-1 ring-white/10 transition hover:shadow-lg">
                <span className="grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-900 text-xl font-extrabold text-white">{a.full_name.slice(0, 1)}</span>
                <p className="mt-3 flex items-center gap-1.5 text-lg font-extrabold">{a.full_name}{a.verified && <BadgeCheck className="text-emerald-300" size={19} />}</p>
                <p className="font-semibold text-slate-400">{a.agency_name || a.company_name || L(locale, "خپلواک ایجنټ", "Independent agent")}</p>
              </Link>
            ))}
          </div>
        </section>}

        {reviews.length > 0 && <section className="mt-12">
          <h2 className="mb-4 flex items-center gap-2 text-2xl font-extrabold"><Star className="fill-amber-400 text-amber-400" />{L(locale, "د خلکو نظرونه", "What people say")}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-3xl glass p-5 ring-1 ring-white/10">
                <Stars value={r.rating} />
                <p className="mt-2 leading-7 text-slate-200">{locale === "ps" ? r.comment_ps || r.comment_en : r.comment_en || r.comment_ps}</p>
              </article>
            ))}
          </div>
        </section>}

        {posts.length > 0 && <section className="mt-12">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold"><Newspaper className="text-cyan-400" />{L(locale, "مقالې او لارښوونې", "Articles & guides")}</h2>
            <Link className="font-bold text-cyan-300" href={`/${locale}/blog`}>{t(locale, "viewAll")}</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.id} href={`/${locale}/blog/${p.slug}`} className="rounded-3xl glass p-5 ring-1 ring-white/10 transition hover:shadow-lg">
                <h3 className="text-lg font-extrabold leading-7">{locale === "ps" ? p.title_ps : p.title_en}</h3>
                <p className="mt-1.5 line-clamp-2 font-semibold text-slate-300">{locale === "ps" ? p.excerpt_ps : p.excerpt_en}</p>
              </Link>
            ))}
          </div>
        </section>}

        <section className="mt-14 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-6 text-white sm:p-10">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-2xl font-extrabold sm:text-3xl">{L(locale, "کور لرې؟ نن یې خپور کړه — وړیا!", "Have a property? Publish it today — free!")}</h2>
              <p className="mt-2 font-semibold text-sky-200/80">{L(locale, "په څو دقیقو کې عکسونه واچوه، زرګونه خلک به یې وګوري. اپلیکیشن هم نصب کړه څو په موبایل کې ژر خلاص شي.", "Add photos in minutes and reach thousands. Install the app for quick access on your phone.")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/${locale}/add`} className="flex min-h-14 items-center gap-2 rounded-full btn-gold px-7 text-lg font-extrabold text-white shadow"><PlusCircle />{t(locale, "add")}</Link>
              <Link href={`/${locale}/calculator`} className="flex min-h-14 items-center gap-2 rounded-full bg-white/10 px-6 font-extrabold backdrop-blur"><Calculator />{L(locale, "قسط حساب کړه", "Calculator")}</Link>
              <span className="flex min-h-14 items-center gap-2 rounded-full bg-white/10 px-6 font-extrabold backdrop-blur"><Download />{t(locale, "install")}</span>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
export type { PropertyType };
