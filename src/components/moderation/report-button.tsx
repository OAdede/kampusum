"use client";

import { FormEvent, useState } from "react";
import { Flag, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ReportButtonProps {
  subjectType: "POST" | "REPLY" | "RESOURCE" | "EVENT" | "COMMUNITY" | "USER" | "MESSAGE";
  subjectId: string;
  subjectLabel: string;
  showLabel?: boolean;
}

const reasons = [
  ["SPAM", "Spam veya reklam"],
  ["HARASSMENT", "Taciz, nefret veya hedef gösterme"],
  ["PRIVACY", "Kişisel veri / mahremiyet"],
  ["COPYRIGHT", "Telif hakkı ihlali"],
  ["MISLEADING", "Yanıltıcı veya sahte bilgi"],
  ["OTHER", "Diğer"],
] as const;

export function ReportButton({ subjectType, subjectId, subjectLabel, showLabel = false }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const isAdminPreview = useAdminPreview();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectType, subjectId, reason: form.get("reason"), details: form.get("details") }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Bildirim gönderilemedi.");
      setOpen(false);
      toast.success("Bildirimin inceleme kuyruğuna alındı");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bildirim gönderilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const targetLabel = subjectType === "USER" ? "Profili" : subjectType === "MESSAGE" ? "Mesajı" : "İçeriği";

  return (
    <Dialog open={!isAdminPreview && open} onOpenChange={(nextOpen) => !isAdminPreview && setOpen(nextOpen)}>
      <DialogTrigger render={<Button type="button" disabled={isAdminPreview} title={isAdminPreview ? "Öğrenci önizlemesinde bildirim gönderilemez" : undefined} variant={showLabel ? "outline" : "ghost"} size={showLabel ? "default" : "icon-sm"} className={showLabel ? "rounded-xl border-[#dfe5ef] bg-white font-extrabold text-[#63708a] shadow-none hover:bg-[#f5f7fb]" : "size-8 rounded-lg text-[#8a95a7] hover:bg-[#ffe9e5] hover:text-[#a34d45]"} />}><Flag className="size-3.5" />{showLabel ? (isAdminPreview ? "Salt okunur" : `${targetLabel} bildir`) : <span className="sr-only">{targetLabel} bildir</span>}</DialogTrigger>
      <DialogContent className="rounded-[24px] sm:max-w-[480px]">
        <form onSubmit={submit}>
          <DialogHeader><DialogTitle className="font-heading text-xl">{targetLabel} bildir</DialogTitle><DialogDescription>“{subjectLabel}” için en uygun nedeni seç. Bildirimin ilgili kullanıcıya gösterilmez.</DialogDescription></DialogHeader>
          <div className="mt-5 grid gap-4">
            <div className="grid gap-2"><Label htmlFor={`reason-${subjectType}-${subjectId}`}>Neden</Label><select id={`reason-${subjectType}-${subjectId}`} name="reason" defaultValue="SPAM" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50">{reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <div className="grid gap-2"><Label htmlFor={`details-${subjectType}-${subjectId}`}>Açıklama <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Textarea id={`details-${subjectType}-${subjectId}`} name="details" maxLength={500} className="min-h-24 resize-none" placeholder="İncelemeye yardımcı olacak kısa bilgi" /></div>
          </div>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving} className="font-extrabold">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Flag className="size-4" />}{saving ? "Gönderiliyor…" : "Bildirimi gönder"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
