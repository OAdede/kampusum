"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CampusError({ unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  return (
    <section className="mx-auto max-w-xl rounded-[26px] border border-[#f0c9c3] bg-white p-8 text-center shadow-[0_18px_55px_rgba(38,55,88,.06)]">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#c34c40]">Bağlantı kesildi</p>
      <h1 className="mt-2 font-heading text-2xl font-bold tracking-[-0.04em] text-[#13213c]">Bu bölüm şu anda yüklenemedi.</h1>
      <p className="mt-3 text-sm font-medium leading-6 text-[#63708a]">Bilgilerin güvende. Bağlantıyı yenileyerek tekrar deneyebilirsin.</p>
      <Button onClick={unstable_retry} className="mt-6 rounded-xl font-extrabold"><RotateCcw className="size-4" />Yeniden dene</Button>
    </section>
  );
}
