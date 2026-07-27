import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Clock3, FlaskConical, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { DemoLoginForm, type DemoLoginAccountOption } from "@/components/auth/demo-login-form";
import { isDemoStudentLoginConfigured } from "@/lib/demo-student-auth";
import { DEMO_STUDENT_ACCOUNT_IDS, DEMO_STUDENTS } from "@/lib/demo-students";

export const metadata: Metadata = {
  title: "Tanıtım öğrenci girişi",
  robots: { index: false, follow: false },
};

export default function DemoStudentSignInPage() {
  const accounts: DemoLoginAccountOption[] = DEMO_STUDENT_ACCOUNT_IDS.map((id) => {
    const account = DEMO_STUDENTS[id];
    return {
      id,
      name: account.name.replace(" · Tanıtım", ""),
      university: account.universityShortName,
      department: account.department,
      code: id === "sdu" ? "SDÜ öğrenci kartı" : "ODTÜ öğrenci kartı",
    };
  });

  return (
    <main className="min-h-dvh bg-[#f5f7fb] px-4 py-5 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between">
        <BrandMark href="/" />
        <Link
          href="/giris"
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#63708a] transition-colors hover:bg-white hover:text-[#2457d6] focus-visible:outline-2 focus-visible:outline-[#2457d6]"
        >
          <ArrowLeft className="size-4" /> LinkedIn girişine dön
        </Link>
      </div>

      <div className="mx-auto mt-5 grid w-full max-w-[1180px] overflow-hidden rounded-[30px] border border-[#dfe5ef] bg-white campus-shadow lg:mt-8 lg:min-h-[650px] lg:grid-cols-[.86fr_1.14fr]">
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#13213c] p-7 text-white sm:p-9 lg:p-11">
          <div>
            <span className="grid size-12 place-items-center rounded-2xl bg-[#f5b942] text-[#332600]">
              <FlaskConical className="size-6" aria-hidden="true" />
            </span>
            <p className="mt-8 font-mono text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#83a6ff]">
              Sunum ve ürün testi
            </p>
            <h1 className="mt-4 max-w-md font-heading text-4xl font-bold leading-[1.04] tracking-[-0.055em] sm:text-5xl">
              Kampüsü öğrenci koltuğundan gör.
            </h1>
            <p className="mt-5 max-w-md text-sm font-medium leading-6 text-white/60">
              İki farklı üniversitedeki gerçek öğrenci arayüzünü, öğrenci yetkileriyle ve canlı verilerle tanıt.
            </p>
          </div>

          <div className="mt-9 grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {[
              { icon: BadgeCheck, title: "Gerçek öğrenci rolü", body: "Yönetim menüleri görünmez." },
              { icon: Clock3, title: "8 saatlik oturum", body: "Tarayıcı kapanınca parola tekrar kullanılabilir." },
              { icon: ShieldCheck, title: "LinkedIn bağımsız", body: "Normal kullanıcı girişini değiştirmez." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.055] p-3.5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-[#f5b942]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-extrabold">{item.title}</p>
                    <p className="mt-1 text-[10px] font-medium leading-4 text-white/45">{item.body}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex items-center px-6 py-8 sm:px-10 lg:px-14 lg:py-10">
          <div className="w-full">
            <p className="font-mono text-[10px] font-extrabold uppercase tracking-[0.19em] text-[#2457d6]">
              Tanıtım girişi
            </p>
            <h2 className="mt-3 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">
              Hangi kampüsü göstereceksin?
            </h2>
            <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-[#63708a]">
              Hesabı seç ve sana verilen tanıtım parolasını gir. Yönetici oturumunu korumak için bu sayfayı ayrı bir tarayıcı profili veya gizli pencerede aç.
            </p>
            <DemoLoginForm accounts={accounts} configured={isDemoStudentLoginConfigured()} />
            <p className="mt-5 text-center text-[10px] font-semibold leading-4 text-[#7a859b]">
              Bu hesaplar yalnızca sunum ve kontrollü test içindir. Gerçek kullanıcılar LinkedIn ile giriş yapar.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
