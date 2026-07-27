import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Clock3, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Akademik e-posta doğrulaması" };

const states = {
  basarili: {
    icon: CheckCircle2,
    title: "Akademik e-postan doğrulandı",
    description: "Erişebildiğin .edu.tr uzantılı adres hesabına bağlandı. Üniversite ve kampüs rolü seçimin kullanıcı beyanı olarak kalır.",
    tone: "bg-[#e5f6ee] text-[#2d8a62]",
  },
  "suresi-doldu": {
    icon: Clock3,
    title: "Bağlantının süresi doldu",
    description: "Güvenlik için doğrulama bağlantıları 30 dakika geçerlidir. Profilinden yeni bir bağlantı isteyebilirsin.",
    tone: "bg-[#fff1c9] text-[#79590b]",
  },
  gecersiz: {
    icon: AlertCircle,
    title: "Bağlantı geçersiz",
    description: "Bağlantı daha önce kullanılmış, değiştirilmiş veya artık geçerli olmayabilir.",
    tone: "bg-[#ffe9e5] text-[#a34d45]",
  },
  hata: {
    icon: AlertCircle,
    title: "Doğrulama tamamlanamadı",
    description: "Geçici bir sorun oluştu. Profilinden yeni bir doğrulama bağlantısı isteyebilirsin.",
    tone: "bg-[#ffe9e5] text-[#a34d45]",
  },
  kullanilamiyor: {
    icon: AlertCircle,
    title: "Doğrulama şu anda kullanılamıyor",
    description: "Servis bağlantısı hazır değil. Lütfen daha sonra yeniden dene.",
    tone: "bg-[#f1f4f8] text-[#5e6b83]",
  },
  "cok-fazla-deneme": {
    icon: Clock3,
    title: "Çok fazla doğrulama denemesi",
    description: "Güvenlik için bu adresten gelen doğrulama denemeleri geçici olarak durduruldu. Kısa bir süre sonra bağlantıya yeniden tıklayabilirsin.",
    tone: "bg-[#fff1c9] text-[#79590b]",
  },
} as const;

export default async function AcademicEmailResultPage({
  searchParams,
}: {
  searchParams: Promise<{ durum?: string }>;
}) {
  const { durum } = await searchParams;
  const state = states[durum as keyof typeof states] || states.gecersiz;
  const Icon = state.icon;

  return (
    <main className="grid min-h-dvh place-items-center bg-[#f5f7fb] p-5">
      <section className="w-full max-w-lg rounded-[28px] border border-[#dfe5ef] bg-white p-7 shadow-[0_24px_80px_rgba(19,33,60,0.10)] sm:p-10">
        <div className={`grid size-14 place-items-center rounded-2xl ${state.tone}`}><Icon className="size-7" /></div>
        <p className="mt-7 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#2457d6]">Kampüsüm güvenliği</p>
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">{state.title}</h1>
        <p className="mt-4 text-sm font-semibold leading-7 text-[#657188]">{state.description}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Button nativeButton={false} render={<Link href="/profil" />} className="rounded-xl font-extrabold"><ShieldCheck className="size-4" />Profilime git</Button>
          <Button nativeButton={false} render={<Link href="/" />} variant="outline" className="rounded-xl font-extrabold">Ana sayfa</Button>
        </div>
      </section>
    </main>
  );
}
