"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, UserX } from "lucide-react";
import { toast } from "sonner";
import { ReportButton } from "@/components/moderation/report-button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function UserSafetyActions({ userId, userName }: { userId: string; userName: string }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const router = useRouter();
  const isAdminPreview = useAdminPreview();

  if (isAdminPreview) {
    return <Button type="button" variant="outline" disabled title="Öğrenci önizlemesinde güvenlik işlemleri kapalıdır" className="rounded-xl bg-white font-extrabold shadow-none"><UserX className="size-4" />Salt okunur önizleme</Button>;
  }

  const block = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/users/${encodeURIComponent(userId)}/block`, { method: "PUT" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Kullanıcı engellenemedi.");
      toast.success(`${userName} engellendi`);
      router.replace("/ogrenciler");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kullanıcı engellenemedi.");
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <ReportButton subjectType="USER" subjectId={userId} subjectLabel={userName} showLabel />
        <Button type="button" variant="outline" onClick={() => setConfirmOpen(true)} className="rounded-xl border-[#e2c7c4] bg-white font-extrabold text-[#a34d45] shadow-none hover:bg-[#fff2f0]">
          <UserX className="size-4" />Kullanıcıyı engelle
        </Button>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Kullanıcıyı engelle</DialogTitle>
            <DialogDescription>{userName} ile birbirinizin profillerini ve içeriklerini göremez, etkileşim kuramazsınız. Engeli daha sonra profilinden kaldırabilirsin.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-6">
            <Button type="button" variant="ghost" onClick={() => setConfirmOpen(false)}>Vazgeç</Button>
            <Button type="button" variant="destructive" disabled={saving} onClick={() => void block()}>
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : <UserX className="size-4" />}
              {saving ? "Engelleniyor…" : "Kullanıcıyı engelle"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
