"use client";
import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Check, ChevronDown, Mail, MessageCircle, Phone, ShieldCheck, Star } from "lucide-react";
import { L } from "@/lib/platform";
import type { Locale } from "@/lib/types";

function Shell({ locale, titlePs, titleEn, children }: { locale: Locale; titlePs: string; titleEn: string; children: React.ReactNode }) {
  return <div className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
    <h1 className="text-3xl font-extrabold sm:text-4xl">{L(locale, titlePs, titleEn)}</h1>
    <div className="mt-6 grid gap-4 leading-8 text-slate-700">{children}</div>
  </div>;
}
const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-3xl bg-white p-6 ring-1 ring-slate-200"><h2 className="text-xl font-extrabold text-slate-900">{title}</h2>
    <div className="mt-2 grid gap-2 font-semibold">{children}</div></section>
);

export function AboutPage({ locale }: { locale: Locale }) {
  return <Shell locale={locale} titlePs="زموږ په اړه" titleEn="About us">
    <Card title="ATAL PROPERTIES">
      <p>{L(locale,
        "ATAL PROPERTIES د افغانستان لپاره د ملکونو پلیټ فارم دی — کور، اپارتمان، دوکان، دفتر او ځمکه د کرایې او خرڅلاو لپاره، په پښتو او English کې، د ټولو ۳۴ ولایتونو سره.",
        "ATAL PROPERTIES is a property platform for Afghanistan — houses, apartments, shops, offices and land for rent and sale, in Pashto and English, across all 34 provinces.")}</p>
      <p>{L(locale, "زموږ شعار: د خپل خوب کور پیدا کړئ.", "Our promise: Find Your Dream Property.")}</p>
    </Card>
    <Card title={L(locale, "زموږ موخه", "Our mission")}>
      <p>{L(locale,
        "هر افغان ته دا اسانه کړو چې په خپله ژبه، په خپل ولایت کې، په خوندي ډول کور پیدا کړي او خپل ملک خپور کړي — بې له منځګړو او پټو فیسونو.",
        "Make it easy for every Afghan to find a home and publish their property in their own language and province, safely — without middlemen or hidden fees.")}</p>
    </Card>
    <Card title={L(locale, "جوړوونکی", "Founder")}>
      <p>{L(locale, "الهام الدین اتل — د ATAL برانډ جوړوونکی (ATAL CODE ACADEMY، ATAL TECH، ATAL PROPERTIES).",
        "Ilhamuddin Atal — founder of the ATAL brand (ATAL CODE ACADEMY, ATAL TECH, ATAL PROPERTIES).")}</p>
      <p className="flex flex-wrap gap-2 pt-1">
        <Link href={`/${locale}/properties`} className="flex min-h-12 items-center rounded-full bg-brand-600 px-6 font-extrabold text-white">{L(locale, "ملکونه وګوره", "Browse properties")}</Link>
        <Link href={`/${locale}/add`} className="flex min-h-12 items-center rounded-full bg-white px-6 font-extrabold text-brand-700 ring-2 ring-brand-600">{L(locale, "ملک اضافه کړه", "Add property")}</Link>
      </p>
    </Card>
  </Shell>;
}

export function ContactPage({ locale }: { locale: Locale }) {
  return <Shell locale={locale} titlePs="اړیکه" titleEn="Contact us">
    <Card title={L(locale, "موږ سره اړیکه ونیسه", "Get in touch")}>
      <a href="https://wa.me/93766448069" target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 rounded-2xl bg-emerald-600 px-5 text-lg font-extrabold text-white">
        <MessageCircle />WhatsApp · <span dir="ltr">+93 766 448 069</span></a>
      <a href="tel:+93766448069" className="flex min-h-14 items-center gap-3 rounded-2xl bg-brand-600 px-5 text-lg font-extrabold text-white">
        <Phone />{L(locale, "زنګ ووهه", "Call us")} · <span dir="ltr">+93 766 448 069</span></a>
      <a href="mailto:ilhamuddinatal@gmail.com" className="flex min-h-14 items-center gap-3 rounded-2xl bg-slate-100 px-5 text-lg font-extrabold text-slate-800">
        <Mail /><span dir="ltr">ilhamuddinatal@gmail.com</span></a>
      <p>{L(locale, "د ځانګړي (Featured) اعلان، ایجنټ کېدو یا ستونزې لپاره په WhatsApp پیغام راولېږه.",
        "Message us on WhatsApp for featured listings, becoming an agent, or any problem.")}</p>
    </Card>
  </Shell>;
}

export function TermsPage({ locale }: { locale: Locale }) {
  const items: [string, string][] = [
    ["یوازې رښتیني ملکونه خپاره کړئ. جعلي اعلان به ړنګ شي او اکاونټ به بند شي.", "Publish only real properties. Fake listings are removed and accounts may be suspended."],
    ["تاسو د خپل اعلان د معلوماتو او عکسونو مسؤل یاست.", "You are responsible for the information and photos in your listing."],
    ["ATAL PROPERTIES د خاوند او اخیستونکي ترمنځ د تړون برخه نه ده؛ تړون په خپله په لیکلي ډول وکړئ.", "ATAL PROPERTIES is not a party to agreements between owners and buyers; always make written agreements yourselves."],
    ["موږ کولای شو اعلان وګورو، تایید کړو، رد کړو یا بند کړو.", "We may review, approve, reject or suspend any listing."],
    ["د بل چا عکسونه یا معلومات بې له اجازې مه کاروئ.", "Do not use other people's photos or information without permission."],
  ];
  return <Shell locale={locale} titlePs="شرایط" titleEn="Terms of use">
    <Card title={L(locale, "د کارولو شرایط", "Terms of use")}>
      {items.map(([ps, en], i) => <p key={i} className="flex gap-2"><Check className="mt-1.5 shrink-0 text-brand-600" size={18} />{L(locale, ps, en)}</p>)}
    </Card>
  </Shell>;
}

export function PrivacyPage({ locale }: { locale: Locale }) {
  const items: [string, string][] = [
    ["موږ ستا نوم، ایمیل او تلیفون یوازې د اکاونټ او اړیکې لپاره ساتو.", "We store your name, email and phone only for your account and contact."],
    ["ستا پاسورډ موږ ته نه ښکاري؛ په خوندي ډول ساتل کېږي.", "We never see your password; it is stored securely."],
    ["ستا معلومات په چا نه پلورو.", "We never sell your information."],
    ["د ملک په اعلان کې چې کوم تلیفون ولیکې، هغه خلکو ته ښکاري.", "The phone number you put in a listing is visible to the public."],
    ["که غواړې اکاونټ دې ړنګ شي، په WhatsApp راته ووایه.", "To delete your account, message us on WhatsApp."],
  ];
  return <Shell locale={locale} titlePs="محرمیت" titleEn="Privacy policy">
    <Card title={L(locale, "ستا معلومات څنګه ساتو", "How we protect your data")}>
      {items.map(([ps, en], i) => <p key={i} className="flex gap-2"><ShieldCheck className="mt-1.5 shrink-0 text-emerald-600" size={18} />{L(locale, ps, en)}</p>)}
    </Card>
  </Shell>;
}

export function SafetyPage({ locale }: { locale: Locale }) {
  const items: [string, string][] = [
    ["کور په خپلو سترګو وګوره، بیا پیسې ورکړه.", "See the property yourself before paying anything."],
    ["له نامعلوم کس سره له کتلو مخکې پیسې مه لېږئ — دا تر ټولو لویه درغلي ده.", "Never send money to a stranger before visiting — this is the most common scam."],
    ["ATAL PROPERTIES هېڅکله د کور لیدلو لپاره پیسې نه غواړي.", "ATAL PROPERTIES never asks for money to view a property."],
    ["د ځمکې قباله په محکمه یا ښاروالۍ کې تایید کړه.", "Verify land deeds at the court or municipality."],
    ["تړون په لیکلي ډول وکړه او رسید واخله.", "Make written agreements and keep receipts."],
    ["که اعلان شکمن وي، د ملک په پاڼه کې «راپور ورکړه» کېکاږه.", "If a listing looks suspicious, tap Report on the property page."],
  ];
  return <Shell locale={locale} titlePs="د خوندیتوب لارښوونې" titleEn="Safety tips">
    <Card title={L(locale, "ځان له درغلۍ وساته", "Protect yourself from scams")}>
      {items.map(([ps, en], i) => <p key={i} className="flex gap-2"><ShieldCheck className="mt-1.5 shrink-0 text-emerald-600" size={18} />{L(locale, ps, en)}</p>)}
    </Card>
  </Shell>;
}

export function FaqPage({ locale }: { locale: Locale }) {
  const faqs: [string, string, string, string][] = [
    ["ملک اضافه کول وړیا دي؟", "هو، لومړني ملکونه وړیا دي. ځانګړی (Featured) اعلان په پیسو دی.", "Is adding a property free?", "Yes, basic listings are free. Featured placement is paid."],
    ["زما ملک ولې نه ښکاري؟", "لومړی Admin یې ګوري. له تایید وروسته خپرېږي.", "Why is my property not visible?", "Admin reviews it first. It appears after approval."],
    ["له خاوند سره څنګه اړیکه ونیسم؟", "د ملک په پاڼه کې زنګ، WhatsApp یا پیغام وکاروه.", "How do I contact the owner?", "Use call, WhatsApp or in-app message on the property page."],
    ["ایجنټ څنګه شم؟", "اکاونټ جوړ کړه، بیا «ایجنټ شه» پاڼه ډکه کړه.", "How do I become an agent?", "Create an account, then complete the Become an agent page."],
    ["ځانګړی اعلان څنګه واخلم؟", "د بیو په پاڼه کې پلان وټاکه او په WhatsApp پیغام راولېږه.", "How do I get a featured listing?", "Choose a plan on the Pricing page and message us on WhatsApp."],
  ];
  const [open, setOpen] = useState(0);
  return <Shell locale={locale} titlePs="عامې پوښتنې" titleEn="FAQ">
    {faqs.map(([qps, aps, qen, aen], i) => (
      <section key={i} className="overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
        <button onClick={() => setOpen(open === i ? -1 : i)} className="flex min-h-14 w-full items-center justify-between gap-3 p-5 text-start text-lg font-extrabold">
          {L(locale, qps, qen)}<ChevronDown className={`shrink-0 transition ${open === i ? "rotate-180" : ""}`} /></button>
        {open === i && <p className="px-5 pb-5 font-semibold text-slate-600">{L(locale, aps, aen)}</p>}
      </section>
    ))}
  </Shell>;
}

export function PricingPage({ locale }: { locale: Locale }) {
  const plans = [
    { name: L(locale, "وړیا", "Free"), price: L(locale, "0 افغانۍ", "0 AFN"), color: "bg-white ring-slate-200",
      features: [L(locale, "ملک اضافه کول", "Add properties"), L(locale, "عکسونه او تفصیل", "Photos & details"), L(locale, "زنګ او WhatsApp اړیکه", "Call & WhatsApp contact"), L(locale, "په لټون کې ښکارېدل", "Appear in search")] },
    { name: L(locale, "ځانګړی — ۷ ورځې", "Featured — 7 days"), price: L(locale, "۵۰۰ افغانۍ", "500 AFN"), color: "bg-gradient-to-br from-brand-600 to-brand-900 text-white", badge: true,
      features: [L(locale, "د لومړۍ پاڼې په سر کې", "Top of homepage"), L(locale, "ځانګړی نښان ★", "Featured badge ★"), L(locale, "په لټون کې لومړی", "First in search"), L(locale, "ډېر لیدونکي", "More views")] },
    { name: L(locale, "ځانګړی — ۳۰ ورځې", "Featured — 30 days"), price: L(locale, "۱٬۵۰۰ افغانۍ", "1,500 AFN"), color: "bg-white ring-slate-200",
      features: [L(locale, "د ۷ ورځو ټولې ګټې", "All 7-day benefits"), L(locale, "یوه میاشت په سر کې", "A full month on top"), L(locale, "د ایجنټانو لپاره غوره", "Best for agents")] },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
      <h1 className="text-center text-3xl font-extrabold sm:text-4xl">{L(locale, "بیې او پلانونه", "Pricing & plans")}</h1>
      <p className="mx-auto mt-2 max-w-2xl text-center font-semibold text-slate-600">
        {L(locale, "ملک اضافه کول وړیا دي. ځانګړی اعلان ستا ملک د ټولو په سر کې راولي.", "Adding properties is free. Featured placement puts your property on top.")}</p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {plans.map((plan) => (
          <section key={plan.name} className={`relative rounded-3xl p-6 ring-1 ${plan.color}`}>
            {plan.badge && <span className="absolute -top-3 start-6 flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-sm font-extrabold text-amber-950"><Star size={14} />{L(locale, "مشهور", "Popular")}</span>}
            <h2 className="text-xl font-extrabold">{plan.name}</h2>
            <p className="mt-2 text-3xl font-extrabold">{plan.price}</p>
            <ul className="mt-5 grid gap-2.5 font-semibold">
              {plan.features.map((f) => <li key={f} className="flex gap-2"><BadgeCheck size={19} className="mt-0.5 shrink-0 text-emerald-500" />{f}</li>)}
            </ul>
            <a href={`https://wa.me/93766448069?text=${encodeURIComponent(L(locale, `سلام، زه «${plan.name}» پلان غواړم.`, `Hello, I want the "${plan.name}" plan.`))}`}
              target="_blank" rel="noreferrer"
              className={`mt-6 flex min-h-14 items-center justify-center rounded-full text-lg font-extrabold ${plan.badge ? "bg-white text-brand-800" : "bg-brand-600 text-white"}`}>
              {L(locale, "په WhatsApp واخله", "Order on WhatsApp")}</a>
          </section>
        ))}
      </div>
      <section className="mt-8 rounded-3xl bg-white p-6 leading-8 ring-1 ring-slate-200">
        <h2 className="text-xl font-extrabold">{L(locale, "تادیه څنګه کېږي؟", "How to pay")}</h2>
        <p className="mt-2 font-semibold text-slate-700">{L(locale,
          "په WhatsApp پیغام راولېږه، موږ به درته د HesabPay یا موبایل پیسو شمېره درکړو. له تادیې وروسته ستا ملک سمدلاسه ځانګړی کېږي. هېڅکله بل چا ته پیسې مه ورکوئ — یوازې رسمي شمېره وکاروئ.",
          "Message us on WhatsApp and we will send the HesabPay or mobile-money number. Your property becomes featured right after payment. Never pay anyone else — use only the official number.")}</p>
      </section>
    </div>
  );
}
