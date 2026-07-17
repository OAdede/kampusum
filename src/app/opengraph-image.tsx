import { ImageResponse } from "next/og";

export const alt = "Kampüsüm — Kampüs hayatın tek yerde";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#13213c",
          color: "white",
          padding: "76px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ position: "absolute", width: 380, height: 380, borderRadius: 999, background: "#2457d6", right: -120, top: -150, display: "flex" }} />
        <div style={{ position: "absolute", width: 260, height: 260, borderRadius: 999, background: "#f5b942", right: 90, bottom: -160, display: "flex" }} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 72, height: 72, borderRadius: 20, background: "#2457d6", fontSize: 36, fontWeight: 800 }}>K</div>
            <div style={{ display: "flex", fontSize: 36, fontWeight: 800 }}>Kampüsüm</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: 860 }}>
            <div style={{ display: "flex", color: "#8fb0ff", fontSize: 20, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase" }}>Üniversite öğrenci ağı</div>
            <div style={{ display: "flex", marginTop: 22, fontSize: 68, lineHeight: 1.08, fontWeight: 800, letterSpacing: -3 }}>Günün, grubun ve geleceğin aynı yerde.</div>
            <div style={{ display: "flex", marginTop: 28, color: "#c8d3e8", fontSize: 24 }}>Etkinlikler · Topluluklar · Kaynaklar · Bağlantılar</div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
