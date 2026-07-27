"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, CheckCircle2, Eye, LoaderCircle, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { AdminPreviewUniversityOption } from "@/lib/admin-student-preview";

interface AdminStudentPreviewPickerProps {
  universities: AdminPreviewUniversityOption[];
  currentUniversityId?: string;
  placement?: "management" | "banner";
}

export function AdminStudentPreviewPicker({
  universities,
  currentUniversityId,
  placement = "management",
}: AdminStudentPreviewPickerProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pendingUniversityId, setPendingUniversityId] = useState<string | null>(null);

  const openCampus = async (university: AdminPreviewUniversityOption) => {
    if (pendingUniversityId) return;
    if (university.id === currentUniversityId) {
      setOpen(false);
      return;
    }

    setPendingUniversityId(university.id);
    try {
      const response = await fetch("/api/admin/student-preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ universityId: university.id }),
      });
      const payload = (await response.json()) as {
        error?: string;
        data?: { href?: string };
      };
      if (!response.ok) throw new Error(payload.error || "Öğrenci görünümü açılamadı.");

      toast.success(`${university.name} öğrenci görünümü açılıyor`);
      setOpen(false);
      router.push(payload.data?.href || "/dashboard");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Öğrenci görünümü açılamadı.");
      setPendingUniversityId(null);
    }
  };

  const isBanner = placement === "banner";

  return (
    <>
      <Button
        type="button"
        size={isBanner ? "sm" : "lg"}
        variant={isBanner ? "outline" : "default"}
        onClick={() => setOpen(true)}
        disabled={universities.length === 0 || pendingUniversityId !== null}
        className={
          isBanner
            ? "h-9 rounded-xl border-[#b79d3d] bg-white/75 px-3 text-[11px] font-extrabold text-[#4c3908] hover:bg-white"
            : "h-11 rounded-xl bg-[#2457d6] px-4 text-xs font-extrabold text-white shadow-[0_10px_24px_rgba(36,87,214,.2)] hover:bg-[#1d49b8]"
        }
      >
        {pendingUniversityId ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        ) : isBanner ? (
          <Building2 className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
        {pendingUniversityId
          ? "Açılıyor…"
          : isBanner
            ? "Kampüsü değiştir"
            : "Öğrenci gözüyle incele"}
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (!pendingUniversityId) setOpen(nextOpen);
        }}
        title="Öğrenci görünümü için kampüs seç"
        description="İncelemek istediğin üniversiteyi ara ve seç."
        showCloseButton
        className="top-1/2! w-[min(620px,calc(100%-2rem))] max-w-[620px] -translate-y-1/2! rounded-[24px]! border border-[#dbe3ef] p-0 shadow-[0_24px_80px_rgba(19,33,60,.2)]"
      >
        <div className="border-b border-[#e4e9f1] bg-[#f8f9fc] px-5 pb-4 pt-5">
          <div className="flex items-start gap-3 pr-8">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]">
              <Eye className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-mono text-[9px] font-extrabold uppercase tracking-[0.17em] text-[#2457d6]">
                227 kampüs · salt okunur
              </p>
              <h2 className="mt-1 font-heading text-lg font-bold text-[#13213c]">
                Hangi öğrencinin ekranını görmek istiyorsun?
              </h2>
              <p className="mt-1 text-xs font-medium leading-5 text-[#75819a]">
                Üniversiteyi seçtiğinde bütün öğrenci sayfaları o kampüse göre açılır.
              </p>
            </div>
          </div>
        </div>

        <CommandInput
          autoFocus
          placeholder="Üniversite veya şehir ara…"
          className="h-10 text-sm"
        />
        <CommandList className="max-h-[360px] px-2 pb-2">
          <CommandEmpty className="py-10 text-center">
            <Search className="mx-auto mb-2 size-5 text-[#9aa5b7]" aria-hidden="true" />
            <p className="text-xs font-bold text-[#63708a]">Bu aramayla eşleşen üniversite yok.</p>
          </CommandEmpty>
          <CommandGroup heading={`${universities.length} aktif üniversite`}>
            {universities.map((university) => {
              const isCurrent = university.id === currentUniversityId;
              const isPending = university.id === pendingUniversityId;

              return (
                <CommandItem
                  key={university.id}
                  value={`${university.name} ${university.location || ""}`}
                  onSelect={() => void openCampus(university)}
                  disabled={pendingUniversityId !== null}
                  data-checked={isCurrent}
                  className="min-h-12 rounded-xl! px-3 py-2"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#eef2f8] text-[#63708a]">
                    {isPending ? (
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Building2 className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-extrabold text-[#273550]">
                      {university.name}
                    </span>
                    {university.location && (
                      <span className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-[#8792a6]">
                        <MapPin className="size-3" aria-hidden="true" />
                        {university.location}
                      </span>
                    )}
                  </span>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#edf8f3] px-2 py-1 text-[9px] font-extrabold text-[#2d795a]">
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                      Şu an açık
                    </span>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
