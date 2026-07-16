import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f5f7fb] px-5">
      <section className="max-w-md text-center">
        <p className="font-mono text-xs font-bold tracking-[0.2em] text-[#2457d6]">404</p>
        <h1 className="mt-3 font-heading text-4xl font-bold text-[#13213c]">Bu sayfa kampüste yok</h1>
        <p className="mt-3 text-sm leading-6 text-[#63708a]">Bağlantı değişmiş veya içerik kaldırılmış olabilir.</p>
        <Button nativeButton={false} render={<Link href="/dashboard" />} className="mt-6 rounded-xl bg-[#2457d6] text-white">
          Ana sayfaya dön
        </Button>
      </section>
    </main>
  );
}
