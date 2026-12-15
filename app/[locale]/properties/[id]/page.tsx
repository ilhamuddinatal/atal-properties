import type { Metadata } from "next";
import { DetailClient } from "@/components/detail-client";
import { sampleProperties } from "@/lib/sample-data";
import type { Locale } from "@/lib/types";
export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const p = sampleProperties.find((x) => x.id === id);
  const title = p ? (locale === "ps" ? p.title_ps : p.title_en) : "ATAL PROPERTIES";
  return { title: `${title} — ATAL PROPERTIES`, description: p ? (locale === "ps" ? p.description_ps : p.description_en) : undefined,
    openGraph: { title, images: p?.images[0] ? [p.images[0]] : [] } };
}
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  return <DetailClient locale={locale as Locale} id={id} />;
}
