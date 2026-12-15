import type { Metadata } from "next";
import { DetailClient } from "@/components/detail-client";
import { fetchPropertyServer } from "@/lib/server-property";
import type { Locale } from "@/lib/types";

const base = process.env.NEXT_PUBLIC_SITE_URL || "https://atal-properties.vercel.app";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const p = await fetchPropertyServer(id);
  const title = p ? (locale === "ps" ? p.title_ps || p.title_en : p.title_en || p.title_ps) : "ATAL PROPERTIES";
  const description = p ? (locale === "ps" ? p.description_ps || p.description_en : p.description_en || p.description_ps) : undefined;
  const ogImage = `${base}/${locale}/properties/${id}/opengraph-image`;
  return {
    title: `${title} — ATAL PROPERTIES`,
    description,
    alternates: { canonical: `${base}/${locale}/properties/${id}` },
    openGraph: { title, description, type: "website", url: `${base}/${locale}/properties/${id}`, images: [{ url: ogImage, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [ogImage] },
  };
}

export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const p = await fetchPropertyServer(id);
  const jsonLd = p ? {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: locale === "ps" ? p.title_ps || p.title_en : p.title_en || p.title_ps,
    description: locale === "ps" ? p.description_ps || p.description_en : p.description_en || p.description_ps,
    url: `${base}/${locale}/properties/${id}`,
    image: p.images?.[0],
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: p.currency,
      availability: p.status === "active" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
    address: {
      "@type": "PostalAddress",
      addressLocality: p.area || p.district_en,
      addressRegion: p.province_en,
      addressCountry: "AF",
    },
    ...(p.latitude && p.longitude ? { geo: { "@type": "GeoCoordinates", latitude: p.latitude, longitude: p.longitude } } : {}),
    numberOfBedrooms: p.bedrooms || undefined,
    numberOfBathroomsTotal: p.bathrooms || undefined,
    floorSize: p.area_m2 ? { "@type": "QuantitativeValue", value: p.area_m2, unitCode: "MTK" } : undefined,
  } : null;
  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      <DetailClient locale={locale as Locale} id={id} />
    </>
  );
}
