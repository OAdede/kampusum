"use client";

import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ModerationError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto grid max-w-[720px] place-items-center rounded-[28px] border border-[#f1d7d2] bg-white px-6 py-16 text-center shadow-[0_18px_55px_rgba(38,55,88,.06)]">
      <span className="grid size-12 place-items-center rounded-2xl bg-[#ffe9e5] text-[#a34d45]">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-heading text-2xl font-bold text-[#13213c]">Yönetim verileri yüklenemedi</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-[#63708a]">Hiçbir karar uygulanmadı. Bağlantıyı yenileyerek güvenli biçimde tekrar deneyebilirsin.</p>
      <Button type="button" className="mt-6 rounded-xl" onClick={reset}>Yeniden dene</Button>
    </section>
  );
}
