"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function AppError({
  error,
  reset,
  title = "Bir şeyler ters gitti",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
}) {
  useEffect(() => {
    console.error("Application boundary caught an error", {
      name: error.name,
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <main className="grid min-h-[60dvh] place-items-center px-5 py-12">
      <section className="w-full max-w-lg rounded-[28px] border border-[#dfe5ef] bg-white p-7 text-center shadow-[0_24px_70px_rgba(19,33,60,0.10)]">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#fff0ed] text-[#b94b3f]">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-2xl font-bold text-[#13213c]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#63708a]">
          Verilerin güvende. Bağlantını kontrol edip işlemi yeniden deneyebilirsin.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-[10px] text-[#9aa5b7]">Hata kodu: {error.digest}</p>
        )}
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button type="button" onClick={reset} className="rounded-xl bg-[#2457d6] text-white">
            <RefreshCw className="size-4" /> Yeniden dene
          </Button>
          <Button nativeButton={false} render={<Link href="/dashboard" />} variant="outline" className="rounded-xl">
            Ana sayfaya dön
          </Button>
        </div>
      </section>
    </main>
  );
}
