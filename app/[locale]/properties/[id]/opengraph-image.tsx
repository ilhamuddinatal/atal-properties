import { ImageResponse } from "next/og";
import { fetchPropertyServer } from "@/lib/server-property";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "ATAL PROPERTIES";

export default async function OgImage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id } = await params;
  const p = await fetchPropertyServer(id);
  // next/og (satori) cannot shape Arabic script — OG image text is English;
  // the page itself remains fully bilingual.
  const title = p ? (p.title_en || "ATAL PROPERTIES") : "ATAL PROPERTIES";
  const price = p ? `${new Intl.NumberFormat("en-US").format(p.price)} ${p.currency}` : "";
  const place = p ? `${p.area}, ${p.province_en}` : "";
  const photo = p?.images?.[0];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "linear-gradient(135deg,#172554,#1d4ed8)", color: "#fff", fontFamily: "sans-serif" }}>
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45 }} />
        )}
        <div style={{ position: "relative", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 56, width: "100%" }}>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: 2 }}>ATAL PROPERTIES</div>
          <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.2, marginTop: 12 }}>{title}</div>
          <div style={{ display: "flex", gap: 24, marginTop: 16, fontSize: 36, fontWeight: 700 }}>
            {price && <span style={{ color: "#fbbf24" }}>{price}</span>}
            {place && <span>{place}</span>}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
