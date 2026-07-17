import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kampüsüm — Üniversite Öğrenci Ağı",
    short_name: "Kampüsüm",
    description: "Kampüs etkinlikleri, topluluklar, öğrenci kaynakları ve güvenli bağlantılar.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f7fb",
    theme_color: "#13213c",
    lang: "tr",
    categories: ["education", "social", "productivity"],
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      { name: "Bugün", short_name: "Bugün", url: "/dashboard" },
      { name: "Etkinlikler", short_name: "Etkinlikler", url: "/etkinlikler" },
      { name: "Topluluklar", short_name: "Topluluklar", url: "/topluluklar" },
    ],
  };
}
