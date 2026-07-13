import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f5f7fb] px-5 py-12">
      <section className="w-full max-w-lg rounded-[28px] border border-[#dfe5ef] bg-white p-8 text-center shadow-[0_18px_55px_rgba(38,55,88,.08)] sm:p-10">
        <div className="flex justify-center"><BrandMark /></div>
        <span className="mx-auto mt-8 grid size-14 place-items-center rounded-2xl bg-[#e8efff] text-[#2457d6]"><Compass className="size-6" /></span>
        <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#2457d6]">404 · Rota bulunamadı</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.045em] text-[#13213c]">Bu durak kampüste yok.</h1>
        <p className="mt-3 text-sm font-medium leading-6 text-[#63708a]">Bağlantı değişmiş veya sayfa kaldırılmış olabilir.</p>
        <Link href="/dashboard" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#13213c] px-5 py-3 text-xs font-extrabold text-white hover:bg-[#1d2d4c]"><ArrowLeft className="size-4" />Ana ekrana dön</Link>
      </section>
    </main>
  );
}
