import type { MetadataRoute } from "next";
const base = process.env.NEXT_PUBLIC_SITE_URL || "https://atal-properties.vercel.app";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/ps/admin", "/en/admin", "/ps/profile", "/en/profile"] }, sitemap: `${base}/sitemap.xml` };
}
