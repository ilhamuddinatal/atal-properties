"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ImagePlus, Trash2 } from "lucide-react";
import { t, type DictKey } from "@/lib/i18n";
import { provinces, districtsOf, provinceByEn } from "@/lib/locations";
import { getSupabase, supabaseConfigured } from "@/lib/supabase";
import { saveLocalListing } from "@/lib/data";
import { L, compressImage } from "@/lib/platform";
import dynamic from "next/dynamic";
const MapView = dynamic(() => import("./map-view").then((m) => m.MapView), { ssr: false, loading: () => <div className="h-[300px] animate-pulse rounded-3xl bg-white/[0.06]" /> });
import { useAuth } from "@/lib/store";
import { PropertyCard } from "./property-card";
import { FACILITIES, PROPERTY_TYPES, type Locale, type Property } from "@/lib/types";

const inputCls = "min-h-12 w-full min-w-0 rounded-2xl border border-white/10 glass px-3 font-semibold";
interface Form { [key: string]: string | string[]; facilities: string[]; images: string[];
  listing_type: string; property_type: string; title_ps: string; title_en: string; description_ps: string; description_en: string;
  price: string; currency: string; rent_period: string; bedrooms: string; bathrooms: string; kitchens: string;
  living_rooms: string; floors: string; area_m2: string; land_area_m2: string; year_built: string; furnished: string;
  province_en: string; district_en: string; area: string; address: string; contact_name: string; contact_phone: string;
  contact_whatsapp: string; video_url: string; tour_url: string; floor_plan_url: string; latitude: string; longitude: string; }
const empty: Form = { listing_type: "rent", property_type: "house", title_ps: "", title_en: "", description_ps: "", description_en: "", price: "", currency: "AFN", rent_period: "month", bedrooms: "3", bathrooms: "1", kitchens: "1", living_rooms: "1", floors: "1", area_m2: "", land_area_m2: "", year_built: "", furnished: "", province_en: "Kabul", district_en: "Kabul", area: "", address: "", contact_name: "", contact_phone: "", contact_whatsapp: "", video_url: "", tour_url: "", floor_plan_url: "", latitude: "", longitude: "", facilities: [], images: [] };

export function AddClient({ locale }: { locale: Locale }) {
  const { user } = useAuth();
  const [step, setStep] = useState(0); const [f, setF] = useState<Form>(empty);
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [photoUrl, setPhotoUrl] = useState("");
  useEffect(() => {
    try { const d = localStorage.getItem("ap_draft"); if (d) setF({ ...empty, ...JSON.parse(d) }); } catch { /* ignore */ }
  }, []);
  useEffect(() => { if (user) setF((p) => ({ ...p, contact_name: p.contact_name || user.full_name, contact_phone: p.contact_phone || user.phone || "", contact_whatsapp: p.contact_whatsapp || user.phone || "" })); }, [user]);
  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const steps = [t(locale, "basicInfo"), t(locale, "details"), t(locale, "facilities"), t(locale, "photos"), t(locale, "location"), t(locale, "contactUs"), t(locale, "preview")];
  const prov = provinceByEn(f.province_en);
  const dist = districtsOf(f.province_en).find((d) => d.name_en === f.district_en);
  const toProperty = (status: Property["status"]): Property => ({
    id: `local-${Date.now()}`, owner_id: user?.id ?? null, listing_type: f.listing_type as Property["listing_type"],
    property_type: f.property_type as Property["property_type"], title_ps: f.title_ps, title_en: f.title_en || f.title_ps,
    description_ps: f.description_ps, description_en: f.description_en || f.description_ps,
    price: Number(f.price) || 0, currency: f.currency as "AFN" | "USD",
    rent_period: f.listing_type === "rent" ? (f.rent_period as Property["rent_period"]) : null,
    bedrooms: Number(f.bedrooms) || 0, bathrooms: Number(f.bathrooms) || 0, kitchens: Number(f.kitchens) || 0,
    living_rooms: Number(f.living_rooms) || 0, floors: Number(f.floors) || 0, area_m2: Number(f.area_m2) || 0,
    land_area_m2: Number(f.land_area_m2) || undefined, year_built: Number(f.year_built) || undefined,
    furnished: f.furnished === "yes", facilities: f.facilities, images: f.images, video_url: f.video_url || undefined,
    tour_url: f.tour_url || undefined, floor_plan_url: f.floor_plan_url || undefined,
    latitude: f.latitude ? Number(f.latitude) : null, longitude: f.longitude ? Number(f.longitude) : null,
    expires_at: new Date(Date.now() + 60 * 86400_000).toISOString(),
    province_en: f.province_en, province_ps: prov?.name_ps ?? f.province_en, district_en: f.district_en,
    district_ps: dist?.name_ps ?? f.district_en, area: f.area, address: f.address,
    contact_name: f.contact_name, contact_phone: f.contact_phone, contact_whatsapp: f.contact_whatsapp || f.contact_phone,
    status, verified: false, featured: false, views: 0, created_at: new Date().toISOString(),
  });
  const saveDraft = () => { localStorage.setItem("ap_draft", JSON.stringify(f)); setMsg(t(locale, "draftSaved")); };
  const submit = async () => {
    setBusy(true); setMsg("");
    const p = toProperty("pending");
    const sb = getSupabase();
    if (sb && user && !user.id.startsWith("demo")) {
      const { id: _id, images, is_sample: _s, ...row } = p;
      let { data, error } = await sb.from("ap_properties").insert(row).select("id").single();
      if (error && /tour_url|floor_plan_url|is_featured|featured_until/.test(error.message)) {
        const { tour_url: _t, floor_plan_url: _f, is_featured: _i, featured_until: _u, ...legacy } = row as Record<string, unknown>;
        ({ data, error } = await sb.from("ap_properties").insert(legacy).select("id").single());
      }
      if (error || !data) { setMsg(`${t(locale, "error")} (${error?.message ?? ""})`); setBusy(false); return; }
      if (images.length) await sb.from("ap_property_images").insert(images.map((url, i) => ({ property_id: data.id, url, sort_order: i })));
    } else {
      saveLocalListing(p);
    }
    localStorage.removeItem("ap_draft"); setBusy(false); setMsg(t(locale, "submitted"));
  };
  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const sb = getSupabase();
    for (const rawFile of Array.from(files).slice(0, 10)) {
      const file = await compressImage(rawFile);
      if (sb && user && !user.id.startsWith("demo")) {
        const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error } = await sb.storage.from("ap-media").upload(path, file);
        if (!error) { const { data } = sb.storage.from("ap-media").getPublicUrl(path); setF((p) => ({ ...p, images: [...p.images, data.publicUrl] })); continue; }
      }
      const reader = new FileReader();
      reader.onload = () => setF((p) => ({ ...p, images: [...p.images, String(reader.result)] }));
      reader.readAsDataURL(file);
    }
  };
  const num = (k: string, label: string) => (
    <label className="font-bold">{label}<input inputMode="numeric" value={f[k]} onChange={(e) => set(k, e.target.value.replace(/[^\d]/g, ""))} className={inputCls} /></label>
  );
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <h1 className="text-3xl font-extrabold">{t(locale, "add")}</h1>
      {!user && <p className="mt-3 rounded-2xl bg-cyan-400/10 p-4 font-semibold text-white">
        <Link className="font-extrabold underline" href={`/${locale}/login`}>{t(locale, "login")}</Link> — {locale === "ps" ? "د ملک خپرولو لپاره اکاونټ جوړ کړه، یا مسوده په دې موبایل کې Save کړه." : "Create an account to publish, or save a draft on this device."}</p>}
      <ol className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1">
        {steps.map((s, i) => (
          <li key={s}><button onClick={() => setStep(i)} className={`flex min-h-12 items-center gap-2 whitespace-nowrap rounded-full px-4 font-extrabold ${i === step ? "btn-grad text-white" : i < step ? "bg-emerald-500/15 text-emerald-300" : "glass text-slate-300 ring-1 ring-white/10"}`}>
            {i < step ? <Check size={17} /> : i + 1}. {s}</button></li>
        ))}
      </ol>
      <section className="mt-5 rounded-3xl glass p-5 shadow-lg shadow-black/30 ring-1 ring-white/10 sm:p-7">
        {step === 0 && <div className="grid gap-4">
          <div className="grid grid-cols-2 gap-2">
            {(["rent", "sale"] as const).map((v) => <button key={v} onClick={() => set("listing_type", v)} className={`min-h-14 rounded-2xl text-lg font-extrabold ${f.listing_type === v ? "btn-grad text-white" : "bg-white/[0.06]"}`}>{t(locale, v)}</button>)}
          </div>
          <label className="font-bold">{t(locale, "propertyType")}<select value={f.property_type} onChange={(e) => set("property_type", e.target.value)} className={inputCls}>{PROPERTY_TYPES.map((tp) => <option key={tp} value={tp}>{t(locale, tp as DictKey)}</option>)}</select></label>
          <label className="font-bold">{t(locale, "title")} (پښتو)<input value={f.title_ps} onChange={(e) => set("title_ps", e.target.value)} className={inputCls} placeholder="په خیرخانه کې ۴ کوټې کور" /></label>
          <label className="font-bold">{t(locale, "title")} (English)<input value={f.title_en} onChange={(e) => set("title_en", e.target.value)} className={inputCls} dir="ltr" /></label>
          <label className="font-bold">{t(locale, "description")} (پښتو)<textarea rows={4} value={f.description_ps} onChange={(e) => set("description_ps", e.target.value)} className="w-full rounded-2xl border border-white/10 p-3 font-semibold" /></label>
          <label className="font-bold">{t(locale, "description")} (English)<textarea rows={3} value={f.description_en} onChange={(e) => set("description_en", e.target.value)} className="w-full rounded-2xl border border-white/10 p-3 font-semibold" dir="ltr" /></label>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {num("price", t(locale, "price"))}
            <label className="font-bold">{t(locale, "currency")}<select value={f.currency} onChange={(e) => set("currency", e.target.value)} className={inputCls}><option value="AFN">AFN — افغانۍ</option><option value="USD">USD — $</option></select></label>
            {f.listing_type === "rent" && <label className="font-bold">{t(locale, "rent")}<select value={f.rent_period} onChange={(e) => set("rent_period", e.target.value)} className={inputCls}><option value="month">{t(locale, "month")}</option><option value="year">{t(locale, "year")}</option><option value="day">{t(locale, "day")}</option></select></label>}
          </div>
        </div>}
        {step === 1 && <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {num("bedrooms", t(locale, "bedrooms"))}{num("bathrooms", t(locale, "bathrooms"))}{num("kitchens", t(locale, "kitchens"))}
          {num("living_rooms", t(locale, "livingRooms"))}{num("floors", t(locale, "floors"))}{num("area_m2", `${t(locale, "area")} (m²)`)}
          {num("land_area_m2", `${t(locale, "landArea")} (m²)`)}{num("year_built", t(locale, "yearBuilt"))}
          <label className="font-bold">{t(locale, "furnished")}<select value={f.furnished} onChange={(e) => set("furnished", e.target.value)} className={inputCls}><option value="">—</option><option value="yes">✓</option><option value="no">✗</option></select></label>
        </div>}
        {step === 2 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {FACILITIES.map((fac) => {
            const on = f.facilities.includes(fac);
            return <button key={fac} onClick={() => setF((p) => ({ ...p, facilities: on ? p.facilities.filter((x) => x !== fac) : [...p.facilities, fac] }))}
              className={`flex min-h-14 items-center gap-2 rounded-2xl px-3 font-extrabold ${on ? "btn-grad text-white" : "bg-white/[0.06] text-slate-200"}`}>{on && <Check size={18} />}{t(locale, fac as DictKey)}</button>;
          })}
        </div>}
        {step === 3 && <div className="grid gap-4">
          <p className="font-semibold text-slate-300">{t(locale, "photoHelp")} · {t(locale, "cover")}{!supabaseConfigured && ` · ${t(locale, "demoAuth")}`}</p>
          <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-cyan-400/40 bg-cyan-400/10 font-extrabold text-cyan-200">
            <ImagePlus size={32} />{t(locale, "photos")}
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
          </label>
          <div className="flex gap-2">
            <input value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="https://…" dir="ltr" className={inputCls} />
            <button onClick={() => { if (photoUrl) { setF((p) => ({ ...p, images: [...p.images, photoUrl] })); setPhotoUrl(""); } }} className="min-h-12 shrink-0 rounded-2xl btn-grad px-4 font-extrabold text-white">{t(locale, "addPhotoUrl")}</button>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {f.images.map((src, i) => (
              <div key={src.slice(0, 40) + i} className="relative overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="aspect-square w-full object-cover" />
                <button aria-label={t(locale, "delete")} onClick={() => setF((p) => ({ ...p, images: p.images.filter((_, j) => j !== i) }))} className="absolute end-1.5 top-1.5 grid size-10 place-items-center rounded-full bg-[#05080f]/80 backdrop-blur-xl text-red-300 shadow"><Trash2 size={18} /></button>
                {i === 0 && <span className="absolute bottom-1.5 start-1.5 rounded-full btn-grad px-2 py-0.5 text-xs font-extrabold text-white">★</span>}
              </div>
            ))}
          </div>
          <label className="font-bold">Video URL<input value={f.video_url} onChange={(e) => set("video_url", e.target.value)} dir="ltr" className={inputCls} placeholder="https://youtube.com/…" /></label>
          <label className="font-bold">{L(locale, "مجازي لیدنه 360° لینک", "Virtual tour 360° link")}<input value={f.tour_url} onChange={(e) => set("tour_url", e.target.value)} dir="ltr" className={inputCls} placeholder="https://…" /></label>
          <label className="font-bold">{L(locale, "د کور نقشې عکس لینک", "Floor plan image link")}<input value={f.floor_plan_url} onChange={(e) => set("floor_plan_url", e.target.value)} dir="ltr" className={inputCls} placeholder="https://…" /></label>
        </div>}
        {step === 4 && <div className="grid gap-4">
          <label className="font-bold">{t(locale, "province")}<select value={f.province_en} onChange={(e) => { set("province_en", e.target.value); const d = districtsOf(e.target.value)[0]; if (d) set("district_en", d.name_en); }} className={inputCls}>
            {provinces.map((p) => <option key={p.name_en} value={p.name_en}>{locale === "ps" ? `${p.name_ps} — ${p.capital_ps}` : `${p.name_en} — ${p.capital_en}`}</option>)}</select></label>
          <label className="font-bold">{t(locale, "district")}<select value={f.district_en} onChange={(e) => set("district_en", e.target.value)} className={inputCls}>
            {districtsOf(f.province_en).map((d) => <option key={d.name_en} value={d.name_en}>{locale === "ps" ? d.name_ps : d.name_en}</option>)}</select></label>
          <label className="font-bold">{t(locale, "areaName")}<input value={f.area} onChange={(e) => set("area", e.target.value)} className={inputCls} placeholder={locale === "ps" ? "خیرخانه" : "Khair Khana"} /></label>
          <label className="font-bold">{t(locale, "address")}<input value={f.address} onChange={(e) => set("address", e.target.value)} className={inputCls} /></label>
          <div>
            <p className="mb-2 font-bold">{L(locale, "په نقشه کې ځای وټاکه (په نقشه کېکاږه)", "Pin the location (tap the map)")}</p>
            <MapView locale={locale} items={[]} height={300}
              pickCoords={f.latitude && f.longitude ? [Number(f.latitude), Number(f.longitude)] : null}
              onPick={(lat, lng) => { set("latitude", lat.toFixed(6)); set("longitude", lng.toFixed(6)); }} />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => navigator.geolocation?.getCurrentPosition(
                (pos) => { set("latitude", pos.coords.latitude.toFixed(6)); set("longitude", pos.coords.longitude.toFixed(6)); },
                () => setMsg(L(locale, "ځای ونه موندل شو. په نقشه کېکاږه.", "Location not found. Tap the map.")))}
                className="min-h-12 rounded-full btn-grad px-5 font-extrabold text-white">{L(locale, "زما اوسنی ځای", "Use my location")}</button>
              {f.latitude && <span className="font-bold text-emerald-300" dir="ltr">📍 {f.latitude}, {f.longitude}</span>}
            </div>
          </div>
        </div>}
        {step === 5 && <div className="grid gap-4">
          <label className="font-bold">{t(locale, "contactName")}<input value={f.contact_name} onChange={(e) => set("contact_name", e.target.value)} className={inputCls} /></label>
          <label className="font-bold">{t(locale, "phone")}<input value={f.contact_phone} onChange={(e) => set("contact_phone", e.target.value)} dir="ltr" inputMode="tel" className={inputCls} placeholder="+93…" /></label>
          <label className="font-bold">WhatsApp<input value={f.contact_whatsapp} onChange={(e) => set("contact_whatsapp", e.target.value)} dir="ltr" inputMode="tel" className={inputCls} placeholder="+93…" /></label>
        </div>}
        {step === 6 && <div className="mx-auto max-w-sm"><PropertyCard p={toProperty("pending")} locale={locale} />
          <p className="mt-4 rounded-2xl bg-cyan-400/10 p-4 font-semibold text-white">{locale === "ps" ? "له لېږلو وروسته به Admin ستاسو ملک وګوري. له تایید وروسته به خپور شي." : "After submitting, admin reviews your property. It is published after approval."}</p></div>}
        {msg && <p className="mt-5 rounded-2xl bg-emerald-500/10 p-4 font-bold text-emerald-300">{msg}</p>}
        <div className="mt-7 flex flex-wrap gap-2">
          {step > 0 && <button onClick={() => setStep(step - 1)} className="min-h-14 rounded-full bg-white/[0.06] px-6 font-extrabold">{t(locale, "back")}</button>}
          <button onClick={saveDraft} className="min-h-14 rounded-full glass px-6 font-extrabold text-cyan-300 ring-2 ring-cyan-400/60">{t(locale, "saveDraft")}</button>
          {step < 6
            ? <button onClick={() => { saveDraft(); setStep(step + 1); }} className="min-h-14 flex-1 rounded-full btn-grad px-6 text-lg font-extrabold text-white">{t(locale, "next")}</button>
            : <button disabled={busy} onClick={submit} className="min-h-14 flex-1 rounded-full bg-emerald-600 px-6 text-lg font-extrabold text-white disabled:opacity-50">{busy ? t(locale, "loading") : t(locale, "submitReview")}</button>}
        </div>
      </section>
    </div>
  );
}
