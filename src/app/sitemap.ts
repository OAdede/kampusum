import type { MetadataRoute } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://kampusum-ecru.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: baseUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${baseUrl}/giris`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/gizlilik`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/kullanim-kosullari`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/topluluk-kurallari`, changeFrequency: "monthly", priority: 0.4 },
  ];
}
