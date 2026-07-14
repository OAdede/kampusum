import Link from "next/link";
import { ArrowRight, BookOpenText, CalendarDays, CheckCircle2, UsersRound } from "lucide-react";
import { isDemoModeEnabled, isLinkedInConfigured } from "@/auth";
import { BrandMark } from "@/components/brand-mark";
import { LoginButton } from "@/components/auth/login-button";

const routeStops = [
  { time: "09.30", title: "Dersin", detail: "Bina · Salon", color: "bg-[#2457d6]" },
  { time: "11.30", title: "Laboratuvarın", detail: "Kampüs", color: "bg-[#62b48d]" },
  { time: "15.00", title: "Topluluk buluşman", detail: "Etkinlik alanı", color: "bg-[#f5b942]" },
];

export default function HomePage() {
  const linkedInReady = isLinkedInConfigured();
  const demoReady = isDemoModeEnabled();

  return (
    <main className="min-h-dvh overflow-hidden bg-[#f5f7fb]">
      <nav className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-5 sm:px-8">
        <BrandMark />
        <Link href="/giris" className="text-sm font-bold text-[#2457d6] hover:underline hover:underline-offset-4">
          Öğrenci girişi
        </Link>
      </nav>

      <section className="mx-auto grid min-h-[calc(100dvh-88px)] max-w-[1180px] items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.02fr_.98fr] lg:gap-20 lg:py-14">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#cbd8f5] bg-[#edf3ff] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#2457d6]">
            <span className="size-1.5 rounded-full bg-[#2457d6]" />
            Öğrencinin kampüs ağı
          </div>

          <h1 className="mt-6 max-w-[680px] text-balance font-heading text-[clamp(2.7rem,7vw,5.6rem)] font-bold leading-[0.96] tracking-[-0.065em] text-[#13213c]">
            Kampüsün tek bir akışta.
          </h1>
          <p className="mt-7 max-w-[560px] text-balance text-[17px] font-medium leading-7 text-[#63708a] sm:text-lg">
            Dersini kaçırma, topluluğunu bul, notunu paylaş. Kampüsüm gününü ders programından kampüs etkinliğine kadar bir araya getirir.
          </p>

          <div className="mt-9 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <LoginButton linkedInReady={linkedInReady} demoReady={demoReady} />
            <span className="flex items-center gap-2 text-xs font-semibold text-[#63708a]">
              <CheckCircle2 className="size-4 text-[#2d8a62]" />
              Yalnızca temel profil bilgisi
            </span>
          </div>

          <div className="mt-10 grid max-w-[560px] grid-cols-3 gap-3 border-t border-[#dfe5ef] pt-6">
            {[
              { icon: CalendarDays, label: "Günlük program" },
              { icon: UsersRound, label: "Öğrenci toplulukları" },
              { icon: BookOpenText, label: "Ders kaynakları" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col gap-2 text-[11px] font-bold leading-4 text-[#63708a] sm:flex-row sm:items-center">
                <item.icon className="size-4 shrink-0 text-[#2457d6]" />
                {item.label}
              </div>
            ))}
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[520px] pb-32 sm:pb-28">
          <div className="campus-shadow relative overflow-hidden rounded-[30px] border border-[#dfe5ef] bg-white p-5 sm:p-7">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#75819a]">Örnek görünüm · Kişisel program</p>
                <h2 className="mt-2 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">Bugünün kampüs rotası</h2>
              </div>
              <span className="grid size-10 place-items-center rounded-xl bg-[#13213c] font-mono text-xs font-bold text-white">3</span>
            </div>

            <div className="relative mt-8 space-y-0 pl-12">
              <div className="absolute bottom-6 left-[18px] top-5 w-px bg-[#dfe5ef]" />
              {routeStops.map((stop, index) => (
                <div key={stop.time} className="relative flex min-h-[92px] items-start gap-4">
                  <span className={`absolute -left-12 top-1 grid size-9 place-items-center rounded-full border-4 border-white ${stop.color} font-mono text-[0px] shadow-sm`}>
                    <span className="size-1.5 rounded-full bg-white" />
                  </span>
                  <span className="w-12 pt-1 font-mono text-[11px] font-semibold text-[#75819a]">{stop.time}</span>
                  <div className="min-w-0 flex-1 border-b border-[#e6ebf3] pb-5">
                    <p className="font-heading text-[15px] font-bold text-[#13213c]">{stop.title}</p>
                    <p className="mt-1 text-xs font-semibold text-[#75819a]">{stop.detail}</p>
                  </div>
                  {index === 0 && (
                    <span className="rounded-full bg-[#edf3ff] px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider text-[#2457d6]">Sırada</span>
                  )}
                </div>
              ))}
            </div>

            <Link href="/dashboard" className="mt-2 flex items-center justify-between rounded-2xl bg-[#13213c] px-4 py-4 text-sm font-bold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#83a6ff]/45">
              Tüm güne bak
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="absolute bottom-1 -left-1 max-w-[240px] rotate-[-2deg] rounded-2xl border border-[#ead891] bg-[#fff1c9] p-4 shadow-lg sm:-left-8">
            <p className="font-mono text-[9px] font-bold uppercase tracking-[0.15em] text-[#7b5d14]">Kampüsten</p>
            <p className="mt-1.5 text-xs font-bold leading-5 text-[#4d3a0e]">Kampüsündeki gerçek etkinlikler burada görünür.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
