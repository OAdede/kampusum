import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://kampusum-ecru.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/giris", "/gizlilik", "/kullanim-kosullari", "/topluluk-kurallari"],
      disallow: [
        "/api/",
        "/dashboard",
        "/akis",
        "/etkinlikler",
        "/topluluklar",
        "/kaynaklar",
        "/ogrenciler",
        "/baglantilar",
        "/mesajlar",
        "/profil",
        "/yonetim/",
        "/baslangic",
        "/hesap-kisitli",
        "/akademik-e-posta",
        "/tanitim-girisi",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
