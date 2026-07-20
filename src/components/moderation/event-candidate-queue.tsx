"use client";

import { useState } from "react";
import { CalendarCheck2, Check, ExternalLink, LoaderCircle, MapPin, X } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { EventCandidateModerationItem } from "@/lib/event-moderation-types";

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function EventCandidateQueue({
  initialCandidates,
}: {
  initialCandidates: EventCandidateModerationItem[];
}) {
  const [candidates, setCandidates] = useState(initialCandidates);
  const [rejecting, setRejecting] = useState<EventCandidateModerationItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  const review = async (
    candidate: EventCandidateModerationItem,
    action: "APPROVE" | "REJECT",
  ) => {
    setPendingId(candidate.id);
    try {
      const response = await fetch(`/api/moderation/event-candidates/${encodeURIComponent(candidate.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, rejectionReason: action === "REJECT" ? rejectionReason : "" }),
      });
      const payload = (await response.json()) as { error?: string; data?: { status?: string } };
      if (!response.ok) throw new Error(payload.error || "Etkinlik adayı işlenemedi.");

      setCandidates((current) => current.filter((item) => item.id !== candidate.id));
      setRejecting(null);
      setRejectionReason("");
      toast.success(payload.data?.status === "DUPLICATE" ? "Mükerrer etkinlik yayına alınmadı" : action === "APPROVE" ? "Etkinlik yayınlandı" : "Etkinlik adayı reddedildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etkinlik adayı işlenemedi.");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <section className="mb-8 rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.045)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e8efff] text-[#2457d6]">
            <CalendarCheck2 className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#13213c]">Resmî etkinlik onayı</h2>
            <p className="mt-1 text-xs font-medium leading-5 text-[#7b879c]">
              Üniversitenin resmî kaynağından gelen etkinlikler onaylanmadan öğrencilere gösterilmez.
            </p>
          </div>
        </div>
        <Badge variant="outline">{candidates.length} bekleyen</Badge>
      </div>

      {candidates.length === 0 ? (
        <p className="mt-4 rounded-xl bg-[#f8f9fc] px-4 py-3 text-xs font-semibold text-[#63708a]">
          İncelenecek resmî etkinlik adayı yok.
        </p>
      ) : (
        <div className="mt-4 divide-y divide-[#e5eaf2]">
          {candidates.map((candidate) => (
            <article key={candidate.id} className="py-5 first:pt-0 last:pb-0">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{candidate.universityName}</Badge>
                    <Badge variant="secondary">{candidate.source.kind}</Badge>
                    <span className="text-[11px] font-bold text-[#63708a]">{candidate.source.name}</span>
                  </div>
                  <h3 className="mt-2 font-heading text-base font-bold text-[#1d2b46]">{candidate.title}</h3>
                  <p className="mt-2 line-clamp-3 text-xs font-medium leading-5 text-[#63708a]">{candidate.description}</p>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-semibold text-[#75819a]">
                    <time dateTime={candidate.startsAt}>{dateFormatter.format(new Date(candidate.startsAt))}</time>
                    <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{candidate.location}</span>
                    <span>{candidate.organizer}</span>
                    {candidate.canonicalUrl && (
                      <a href={candidate.canonicalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2457d6] hover:underline">
                        Resmî sayfa <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={pendingId === candidate.id} onClick={() => { setRejecting(candidate); setRejectionReason(""); }}>
                    <X className="size-4" />Reddet
                  </Button>
                  <Button type="button" size="sm" disabled={pendingId === candidate.id} onClick={() => void review(candidate, "APPROVE")}>
                    {pendingId === candidate.id ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
                    Onayla
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={Boolean(rejecting)} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent className="rounded-[24px] sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Etkinlik adayını reddet</DialogTitle>
            <DialogDescription>Kaynağın sonraki taramalarında aynı kayıt yeniden değerlendirilmez.</DialogDescription>
          </DialogHeader>
          <div className="mt-5 grid gap-2">
            <Label htmlFor="event-rejection-reason">Ret gerekçesi</Label>
            <Textarea id="event-rejection-reason" value={rejectionReason} onChange={(event) => setRejectionReason(event.target.value)} maxLength={1000} className="min-h-24 resize-none" placeholder="Neden yayınlanmaması gerektiğini kısa biçimde yaz." />
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="ghost" onClick={() => setRejecting(null)}>Vazgeç</Button>
            <Button type="button" variant="destructive" disabled={!rejecting || rejectionReason.trim().length < 5 || Boolean(pendingId)} onClick={() => rejecting && void review(rejecting, "REJECT")}>
              {pendingId ? <LoaderCircle className="size-4 animate-spin" /> : <X className="size-4" />}Reddet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
