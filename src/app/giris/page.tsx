import type { Metadata } from "next";
import Link from "next/link";
import { Check, FlaskConical, ShieldCheck } from "lucide-react";
import { isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { isDemoStudentLoginConfigured } from "@/lib/demo-student-auth";
import { BrandMark } from "@/components/brand-mark";
import { LoginButton } from "@/components/auth/login-button";

export const metadata: Metadata = { title: "Giriş" };

// Known Auth.js error codes mapped to concise Turkish copy. Unknown codes fall
// back to a generic message so raw provider/config details are never shown.
const SIGN_IN_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked: "Bu e-posta farklı bir giriş yöntemiyle ilişkili. Daha önce kullandığın yöntemle devam et.",
  AccessDenied: "Giriş izni verilmedi. Devam etmek için LinkedIn erişimini onaylaman gerekiyor.",
  Verification: "Giriş bağlantısının süresi doldu veya zaten kullanıldı. Lütfen yeniden dene.",
  Configuration: "Giriş şu anda kullanılamıyor. Lütfen birazdan yeniden dene.",
};

function describeSignInError(error: string | string[] | undefined): string | null {
  const code = Array.isArray(error) ? error[0] : error;
  if (!code) return null;
  return SIGN_IN_ERROR_MESSAGES[code] || "LinkedIn ile giriş tamamlanamadı. Lütfen yeniden dene.";
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const linkedInReady = isLinkedInConfigured();
  const demoReady = isDemoModeEnabled();
  // The restricted presentation accounts work wherever their password hashes are
  // configured, independently of local demo mode. Tying the entry point to the
  // same check keeps the link from pointing at a page that cannot sign anyone in.
  const demoStudentReady = isDemoStudentLoginConfigured();
  const errorMessage = describeSignInError((await searchParams).error);

  return (
    <main className="grid min-h-dvh min-w-0 grid-cols-[minmax(0,1fr)] overflow-x-clip bg-[#f5f7fb] lg:grid-cols-[1.05fr_.95fr]">
      <section className="hidden min-h-dvh flex-col justify-between overflow-hidden bg-[#13213c] p-12 text-white lg:flex">
        <BrandMark inverted href="/" />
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

      <section className="flex min-h-dvh min-w-0 items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full min-w-0 max-w-[440px]">
          <div className="mb-10 flex items-center lg:hidden">
            <BrandMark href="/" />
          </div>
          <div className="min-w-0 rounded-[28px] border border-[#dfe5ef] bg-white p-7 campus-shadow sm:p-9">
            <div className="grid size-12 place-items-center rounded-2xl bg-[#edf3ff] text-[#2457d6]"><ShieldCheck className="size-6" /></div>
            <h2 className="mt-6 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Kampüse hoş geldin.</h2>
            <p className="mt-3 text-sm font-medium leading-6 text-[#63708a]">Profilini oluşturmak ve öğrenci ağını kişiselleştirmek için LinkedIn hesabınla devam et.</p>
            {errorMessage && (
              <div role="alert" className="mt-6 rounded-xl border border-[#efc7c2] bg-[#fff1ef] px-4 py-3 text-xs font-semibold leading-5 text-[#a23e32]">
                {errorMessage}
              </div>
            )}
            <LoginButton linkedInReady={linkedInReady} demoReady={demoReady} className="mt-8 w-full" />
            {demoStudentReady && (
              <div className="mt-4 flex items-center justify-center gap-2 text-[11px] font-semibold text-[#63708a]">
                <FlaskConical className="size-3.5 text-[#2457d6]" aria-hidden="true" />
                <span>Tanıtım hesabın mı var?</span>
                <Link href="/tanitim-girisi" className="font-extrabold text-[#2457d6] hover:underline hover:underline-offset-4">
                  Öğrenci olarak gir
                </Link>
              </div>
            )}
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
