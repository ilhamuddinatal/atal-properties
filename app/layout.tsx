import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "ATAL PROPERTIES — د خپل خوب کور پیدا کړئ",
  description: "Find houses, apartments, shops and land for rent and sale across Afghanistan. Pashto & English.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ATAL PROPERTIES", statusBarStyle: "black-translucent" },
  icons: { icon: [{ url: "/app-icon/192", sizes: "192x192", type: "image/png" }], apple: [{ url: "/app-icon/180", sizes: "180x180", type: "image/png" }] },
  openGraph: { title: "ATAL PROPERTIES", description: "د خپل خوب کور پیدا کړئ — Find Your Dream Property", type: "website" },
};
export const viewport: Viewport = { themeColor: "#05080f", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: { children: React.ReactNode }) { return children; }
