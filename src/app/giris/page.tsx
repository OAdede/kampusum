import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { BrandMark } from "@/components/brand-mark";
import { LoginButton } from "@/components/auth/login-button";

export const metadata: Metadata = { title: "Giriş" };

export default function SignInPage() {
  const linkedInReady = isLinkedInConfigured();
  const demoReady = isDemoModeEnabled();

  return (
    <main className="grid min-h-dvh bg-[#f5f7fb] lg:grid-cols-[1.05fr_.95fr]">
      <section className="hidden min-h-dvh flex-col justify-between overflow-hidden bg-[#13213c] p-12 text-white lg:flex">
        <BrandMark inverted />
        <div className="max-w-xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#83a6ff]">Kampüsüm öğrenci ağı</p>
          <h1 className="mt-5 text-balance font-heading text-5xl font-bold leading-[1.05] tracking-[-0.055em]">Günün, grubun ve geleceğin aynı yerde.</h1>
          <div className="mt-10 grid gap-4">
            {["Kişiselleştirilmiş ders ve etkinlik akışı", "Topluluklar ve öğrenci kaynakları", "LinkedIn kimliğiyle güvenli giriş"].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm font-semibold text-white/65">
                <span className="grid size-6 place-items-center rounded-full bg-white/10 text-[#f5b942]"><Check className="size-3.5" /></span>
                {item}
              </div>
            ))}
          </div>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/30">Üniversitelerden bağımsız, öğrencilerle büyüyen kampüs ağı</p>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px]">
          <div className="mb-10 flex items-center justify-between lg:hidden">
            <BrandMark />
            <Link href="/" className="flex items-center gap-2 text-xs font-bold text-[#63708a]"><ArrowLeft className="size-4" /> Geri dön</Link>
          </div>
          <div className="rounded-[28px] border border-[#dfe5ef] bg-white p-7 campus-shadow sm:p-9">
            <div className="grid size-12 place-items-center rounded-2xl bg-[#edf3ff] text-[#2457d6]"><ShieldCheck className="size-6" /></div>
            <h2 className="mt-6 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Kampüse hoş geldin.</h2>
            <p className="mt-3 text-sm font-medium leading-6 text-[#63708a]">Profilini oluşturmak ve öğrenci ağını kişiselleştirmek için LinkedIn hesabınla devam et.</p>
            <LoginButton linkedInReady={linkedInReady} demoReady={demoReady} className="mt-8 w-full" />
            <div className="my-7 h-px bg-[#e5eaf2]" />
            <p className="text-center text-[11px] font-medium leading-5 text-[#7a859b]">
              LinkedIn şifren Kampüsüm ile paylaşılmaz. İlk girişte <Link href="/kullanim-kosullari" className="font-bold text-[#2457d6] hover:underline">kullanım koşullarını</Link>, <Link href="/topluluk-kurallari" className="font-bold text-[#2457d6] hover:underline">topluluk kurallarını</Link> ve <Link href="/gizlilik" className="font-bold text-[#2457d6] hover:underline">gizlilik açıklamasını</Link> onaylaman istenir.
            </p>
          </div>
          {!linkedInReady && demoReady && (
            <p className="mt-4 rounded-xl border border-[#ead891] bg-[#fff8df] px-4 py-3 text-center text-xs font-semibold text-[#6a5010]">
              Tanıtım modu açık. Kampüsüm’ü örnek öğrenci profiliyle keşfedebilirsin.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
