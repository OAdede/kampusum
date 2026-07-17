import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Sora } from "next/font/google";
import { connection } from "next/server";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Providers } from "@/components/providers";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://kampusum-ecru.vercel.app"),
  applicationName: "Kampüsüm",
  title: {
    default: "Kampüsüm — Kampüs hayatın tek yerde",
    template: "%s · Kampüsüm",
  },
  description:
    "Derslerini, kampüs etkinliklerini, toplulukları ve öğrenci kaynaklarını tek yerde bul.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "Kampüsüm",
    title: "Kampüsüm — Kampüs hayatın tek yerde",
    description: "Etkinlikleri, toplulukları, öğrenci kaynaklarını ve kampüs bağlantılarını tek yerde keşfet.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kampüsüm — Kampüs hayatın tek yerde",
    description: "Etkinlikleri, toplulukları, öğrenci kaynaklarını ve kampüs bağlantılarını tek yerde keşfet.",
  },
  alternates: { canonical: "/" },
  appleWebApp: {
    capable: true,
    title: "Kampüsüm",
    statusBarStyle: "default",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Nonce-based CSP requires request-time rendering so Next.js can attach the
  // per-request nonce to every framework and application script.
  await connection();

  return (
    <html
      lang="tr"
      data-scroll-behavior="smooth"
      className={`${manrope.variable} ${sora.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
