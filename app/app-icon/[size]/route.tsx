import { ImageResponse } from "next/og";
export const runtime = "edge";
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: s } = await params;
  const size = Math.min(1024, Math.max(48, Number(s) || 512));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(145deg,#1e40af,#2563eb 60%,#0ea5e9)", borderRadius: Math.round(size * 0.18), fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: Math.round(size * 0.42), lineHeight: 1 }}>🏠</div>
        <div style={{ marginTop: Math.round(size * 0.03), color: "#fff", fontSize: Math.round(size * 0.15), fontWeight: 800, letterSpacing: Math.round(size * 0.02) }}>ATAL</div>
      </div>
    ),
    { width: size, height: size },
  );
}
