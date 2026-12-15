import type { MetadataRoute } from "next";
import { sampleProperties } from "@/lib/sample-data";
const base = process.env.NEXT_PUBLIC_SITE_URL || "https://atal-properties.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/properties", "/add", "/login", "/register", "/agents", "/blog", "/pricing", "/calculator", "/about", "/contact", "/safety", "/faq", "/terms", "/privacy"];
  const out: MetadataRoute.Sitemap = [];
  for (const locale of ["ps", "en"]) {
    for (const p of pages) out.push({ url: `${base}/${locale}${p}`, changeFrequency: "daily", priority: p === "" ? 1 : 0.8 });
    for (const prop of sampleProperties) out.push({ url: `${base}/${locale}/properties/${prop.id}`, changeFrequency: "weekly", priority: 0.6 });
    for (const slug of ["how-to-rent-house-afghanistan", "buying-land-checklist", "sell-property-faster"])
      out.push({ url: `${base}/${locale}/blog/${slug}`, changeFrequency: "monthly", priority: 0.6 });
  }
  return out;
}
