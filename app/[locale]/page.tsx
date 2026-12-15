import type { Metadata } from "next";
import { HomeClient } from "@/components/home-client";
import type { Locale } from "@/lib/types";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return locale === "en"
    ? { title: "ATAL PROPERTIES — Find Your Dream Property in Afghanistan", description: "Houses, apartments, shops and land for rent and sale in all 34 provinces of Afghanistan." }
    : { title: "ATAL PROPERTIES — د خپل خوب کور پیدا کړئ", description: "په ټول افغانستان کې کور، اپارتمان، دوکان او ځمکه د کرایې او خرڅلاو لپاره." };
}
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <HomeClient locale={locale as Locale} />;
}
