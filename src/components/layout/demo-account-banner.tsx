import { FlaskConical, GraduationCap } from "lucide-react";

interface DemoAccountBannerProps {
  universityName: string;
}

export function DemoAccountBanner({ universityName }: DemoAccountBannerProps) {
  return (
    <section
      className="border-b border-[#d7c16c] bg-[#fff4c8] px-3 py-2.5 text-[#4c3908] sm:px-6"
      aria-label="Tanıtım hesabı bilgisi"
    >
      <div className="mx-auto flex max-w-[1480px] items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#13213c] text-[#f5b942]">
          <FlaskConical className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[9px] font-extrabold uppercase tracking-[0.17em]">
            Tanıtım öğrencisi · canlı ortam
          </p>
          <p className="mt-0.5 text-[11px] font-bold leading-4 sm:text-xs">
            Gerçek öğrenci değildir. Yaptığın paylaşım ve işlemler canlı veriye kaydolur.
          </p>
        </div>
        <span className="hidden max-w-[280px] items-center gap-2 truncate rounded-full bg-white/65 px-3 py-1.5 text-[10px] font-bold sm:inline-flex" title={universityName}>
          <GraduationCap className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{universityName}</span>
        </span>
      </div>
    </section>
  );
}
