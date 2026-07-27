"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, LoaderCircle, LockKeyhole, X } from "lucide-react";
import { toast } from "sonner";
import { AdminStudentPreviewPicker } from "@/components/admin-preview/admin-student-preview-picker";
import { Button } from "@/components/ui/button";
import type { AdminPreviewUniversityOption } from "@/lib/admin-student-preview";

interface AdminPreviewBannerProps {
  universityId: string;
  universityName: string;
  universities: AdminPreviewUniversityOption[];
}

export function AdminPreviewBanner({
  universityId,
  universityName,
  universities,
}: AdminPreviewBannerProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  const exitPreview = async () => {
    if (pending) return;
    setPending(true);
    try {
      const response = await fetch("/api/admin/student-preview", { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Önizleme kapatılamadı.");
      router.push(`/yonetim/moderasyon?universite=${encodeURIComponent(universityId)}`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Önizleme kapatılamadı.");
      setPending(false);
    }
  };

  return (
    <section className="border-b border-[#d7c16c] bg-[#fff4c8] px-3 py-2.5 text-[#4c3908] sm:px-6" aria-label="Öğrenci görünümü denetimleri">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#13213c] text-[#f5b942]">
          <Eye className="size-4.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="font-mono text-[9px] font-extrabold uppercase tracking-[0.17em]">Öğrenci önizlemesi</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 text-[9px] font-extrabold">
              <LockKeyhole className="size-3" aria-hidden="true" /> Salt okunur
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs font-bold sm:text-sm" title={universityName}>{universityName}</p>
        </div>

        <AdminStudentPreviewPicker
          universities={universities}
          currentUniversityId={universityId}
          placement="banner"
        />

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void exitPreview()}
          disabled={pending}
          className="h-9 rounded-xl border-[#b79d3d] bg-white/75 px-3 text-[11px] font-extrabold text-[#4c3908] hover:bg-white"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin" /> : <X className="size-4" aria-hidden="true" />}
          <span className="hidden sm:inline">Önizlemeyi kapat</span>
          <span className="sm:hidden">Kapat</span>
        </Button>
      </div>
    </section>
  );
}
