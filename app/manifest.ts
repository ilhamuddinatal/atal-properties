import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "ATAL PROPERTIES — د خپل خوب کور پیدا کړئ",
    short_name: "ATAL Properties",
    description: "Find Your Dream Property in Afghanistan",
    id: "/ps", start_url: "/ps", scope: "/", display: "standalone", orientation: "portrait",
    background_color: "#05080f", theme_color: "#05080f", lang: "ps", dir: "rtl",
    categories: ["real estate", "productivity"],
    icons: [
      { src: "/app-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "لټون Search", url: "/ps/properties", icons: [{ src: "/app-icon/192", sizes: "192x192", type: "image/png" }] },
      { name: "ملک اضافه کړه Add", url: "/ps/add", icons: [{ src: "/app-icon/192", sizes: "192x192", type: "image/png" }] },
    ],
  };
}
