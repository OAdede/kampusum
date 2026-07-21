"use client";

import { FormEvent, useState } from "react";
import { CheckCircle2, LoaderCircle, MailCheck, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Viewer } from "@/lib/mock-data";

interface AcademicEmailVerificationProps {
  viewer: Viewer;
  deliveryConfigured: boolean;
}

export function AcademicEmailVerification({ viewer, deliveryConfigured }: AcademicEmailVerificationProps) {
  const [email, setEmail] = useState(viewer.academicEmail);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const academicallyVerified = viewer.campusMembershipStatus === "ACADEMIC_EMAIL_VERIFIED" && Boolean(viewer.academicEmailVerifiedAt);
  const isAdminPreview = useAdminPreview();

  if (isAdminPreview) {
    return <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5"><div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#eef3fb] text-[#63708a]"><MailCheck className="size-5" /></span><div><p className="text-xs font-extrabold text-[#273550]">Akademik e-posta doğrulaması</p><p className="mt-1 text-[10px] font-semibold leading-5 text-[#7b879c]">Öğrenciler bu alandan .edu.tr adreslerini doğrular. Önizleme herhangi bir e-posta göndermez.</p></div></div></section>;
  }

  const requestVerification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSending(true);
    try {
      const response = await fetch("/api/academic-email/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json()) as { error?: string; alreadyVerified?: boolean };
      if (!response.ok) throw new Error(payload.error || "Doğrulama e-postası gönderilemedi.");
      if (payload.alreadyVerified) {
        toast.success("Bu akademik e-posta zaten doğrulanmış");
        return;
      }
      setSent(true);
      toast.success("Doğrulama bağlantısı gönderildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Doğrulama e-postası gönderilemedi.");
    } finally {
      setSending(false);
    }
  };

  if (academicallyVerified) {
    return (
      <section className="rounded-[24px] border border-[#bfe7d5] bg-[#f5fcf8] p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#dff4e9] text-[#2d8a62]"><MailCheck className="size-5" /></span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5"><p className="text-xs font-extrabold text-[#214c3b]">Akademik e-posta doğrulandı</p><CheckCircle2 className="size-4 text-[#2d8a62]" /></div>
            <p className="mt-1 break-all text-xs font-semibold text-[#587568]">{viewer.academicEmail}</p>
            <p className="mt-2 text-[10px] font-semibold leading-5 text-[#6d887b]">Bu rozet, .edu.tr adresine erişimini gösterir; seçtiğin üniversite ve rol ayrıca kurum tarafından doğrulanmış sayılmaz.</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#fff1c9] text-[#79590b]"><MailCheck className="size-5" /></span>
        <div>
          <p className="text-xs font-extrabold text-[#273550]">Akademik e-postanı doğrula</p>
          <p className="mt-1 text-[10px] font-semibold leading-5 text-[#7b879c]">Erişebildiğin .edu.tr adresine 30 dakika geçerli, tek kullanımlık bir bağlantı gönderilir.</p>
        </div>
      </div>

      {sent ? (
        <div className="mt-4 rounded-xl bg-[#e8efff] p-3 text-[11px] font-semibold leading-5 text-[#294b9a]">Bağlantıyı gönderdik. Gelen kutunu ve gereksiz klasörünü kontrol et.</div>
      ) : (
        <form onSubmit={requestVerification} className="mt-4 grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="academic-email" className="text-[10px] font-extrabold">Üniversite e-postası</Label>
            <Input id="academic-email" type="email" required maxLength={254} autoComplete="email" placeholder="ad.soyad@ogr.universite.edu.tr" value={email} onChange={(event) => setEmail(event.target.value)} disabled={!deliveryConfigured || sending} />
          </div>
          <Button type="submit" disabled={!deliveryConfigured || sending} className="w-full rounded-xl text-xs font-extrabold">
            {sending ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
            {sending ? "Gönderiliyor…" : "Doğrulama bağlantısı gönder"}
          </Button>
          {!deliveryConfigured && <p className="text-[10px] font-semibold leading-5 text-[#a34d45]">E-posta servisi hazırlanıyor; doğrulama kısa süre içinde açılacak.</p>}
        </form>
      )}
    </section>
  );
}
