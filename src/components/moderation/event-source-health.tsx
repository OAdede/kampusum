"use client";

import { FormEvent, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, ExternalLink, LoaderCircle, Plus, RadioTower } from "lucide-react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getEventSourceHealthState, type EventSourceHealthItem } from "@/lib/event-moderation-types";
import type { ManagementUniversityOption } from "@/lib/management-scope";

const dateFormatter = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export function EventSourceHealth({
  initialSources,
  universities,
  selectedUniversityId,
}: {
  initialSources: EventSourceHealthItem[];
  universities: ManagementUniversityOption[];
  selectedUniversityId: string | null;
}) {
  const [sources, setSources] = useState(initialSources);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const sourceUniversities = selectedUniversityId
    ? universities.filter((university) => university.id === selectedUniversityId)
    : universities;

  const addSource = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await fetch("/api/moderation/event-sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          universityId: String(form.get("universityId") || ""),
          name: String(form.get("name") || ""),
          feedUrl: String(form.get("feedUrl") || ""),
          kind: String(form.get("kind") || "RSS"),
          fetchIntervalMinutes: Number(form.get("fetchIntervalMinutes") || 1440),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        data?: Pick<EventSourceHealthItem, "id" | "universityId" | "universityName" | "name" | "feedUrl" | "kind" | "status">;
      };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Etkinlik kaynağı eklenemedi.");

      const now = new Date().toISOString();
      setSources((current) => [
        {
          ...payload.data!,
          nextFetchAt: now,
          lastSuccessAt: null,
          fetchIntervalMinutes: Number(form.get("fetchIntervalMinutes") || 1440),
          consecutiveFailures: 0,
          lastError: null,
          pendingCandidateCount: 0,
        },
        ...current.filter((source) => source.id !== payload.data!.id),
      ]);
      setOpen(false);
      toast.success("Etkinlik kaynağı kaydedildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etkinlik kaynağı eklenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const healthyCount = sources.filter((source) => getEventSourceHealthState(source) === "HEALTHY").length;
  const problemCount = sources.length - healthyCount;

  return (
    <section className="mt-8 rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.045)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e5f6ee] text-[#2d8a62]"><RadioTower className="size-5" /></span>
          <div>
            <h2 className="font-heading text-lg font-bold text-[#13213c]">Etkinlik kaynakları</h2>
            <p className="mt-1 text-xs font-medium leading-5 text-[#7b879c]">Yalnızca resmî HTTPS RSS veya ICS adreslerini ekle. Yeni kayıtlar önce onay kuyruğuna düşer.</p>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button type="button" size="sm" />}><Plus className="size-4" />Kaynak ekle</DialogTrigger>
          <DialogContent className="rounded-[24px] sm:max-w-[520px]">
            <form onSubmit={addSource}>
              <DialogHeader><DialogTitle className="font-heading text-xl">Resmî etkinlik kaynağı ekle</DialogTitle><DialogDescription>Kaynak adresi sunucu tarafında özel ağ ve yönlendirme güvenlik kontrollerinden geçirilir.</DialogDescription></DialogHeader>
              <div className="mt-5 grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="source-university">Üniversite</Label>
                  <select
                    id="source-university"
                    name="universityId"
                    required
                    defaultValue={selectedUniversityId ?? ""}
                    className="h-9 min-w-0 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"
                  >
                    <option value="" disabled>Üniversite seç</option>
                    {sourceUniversities.map((university) => (
                      <option key={university.id} value={university.id}>{university.name}</option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-2"><Label htmlFor="source-name">Kaynak adı</Label><Input id="source-name" name="name" required minLength={3} maxLength={160} placeholder="Üniversite resmî etkinlikleri" /></div>
                <div className="grid gap-2"><Label htmlFor="source-url">RSS veya ICS adresi</Label><Input id="source-url" name="feedUrl" type="url" required maxLength={2048} placeholder="https://universite.edu.tr/etkinlikler.rss" /></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2"><Label htmlFor="source-kind">Kaynak türü</Label><select id="source-kind" name="kind" defaultValue="RSS" className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="RSS">RSS / XML</option><option value="ICS">ICS takvimi</option></select></div>
                  <div className="grid gap-2"><Label htmlFor="source-interval">Tarama sıklığı</Label><select id="source-interval" name="fetchIntervalMinutes" defaultValue="1440" className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="1440">Günde bir</option><option value="10080">Haftada bir</option></select></div>
                </div>
              </div>
              <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Kaydediliyor…" : "Kaynağı kaydet"}</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#f5f7fb] p-4"><p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#7b879c]">Toplam kaynak</p><p className="mt-2 text-2xl font-extrabold text-[#13213c]">{sources.length}</p></div>
        <div className="rounded-2xl bg-[#edf8f3] p-4"><p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#527965]">Sağlıklı</p><p className="mt-2 text-2xl font-extrabold text-[#2d8a62]">{healthyCount}</p></div>
        <div className="rounded-2xl bg-[#fff4e8] p-4"><p className="font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-[#8b6639]">İncelenecek</p><p className="mt-2 text-2xl font-extrabold text-[#a56c2e]">{problemCount}</p></div>
      </div>

      {sources.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-[#cfd7e4] px-4 py-6 text-center text-xs font-semibold text-[#63708a]">Bu yönetim kapsamında otomatik etkinlik kaynağı tanımlanmamış. Öğrenciler yine elle etkinlik yayınlayabilir.</p>
      ) : (
        <div className="mt-4 divide-y divide-[#e5eaf2]">
          {sources.map((source) => {
            const healthState = getEventSourceHealthState(source);
            const healthy = healthState === "HEALTHY";
            const healthLabel = healthState === "UNVERIFIED"
              ? "Henüz doğrulanmadı"
              : healthState === "DEGRADED"
                ? "Hata veriyor"
                : healthState === "STALE"
                  ? "Güncel değil"
                  : healthState === "INACTIVE"
                    ? "Devre dışı"
                    : "Sağlıklı";
            return (
              <article key={source.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  <span className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg ${healthy ? "bg-[#e5f6ee] text-[#2d8a62]" : "bg-[#fff1e5] text-[#b56b2f]"}`}>{healthy ? <CheckCircle2 className="size-4" /> : <AlertTriangle className="size-4" />}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-extrabold text-[#273550]">{source.name}</h3><Badge variant="secondary">{source.universityName}</Badge><Badge variant="outline">{source.kind}</Badge><Badge variant={healthy ? "secondary" : "outline"}>{healthLabel}</Badge></div>
                    <a href={source.feedUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[11px] font-semibold text-[#2457d6] hover:underline">{source.feedUrl}<ExternalLink className="size-3 shrink-0" /></a>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-semibold text-[#7b879c]"><span>Son başarı: {source.lastSuccessAt ? dateFormatter.format(new Date(source.lastSuccessAt)) : "Henüz yok"}</span><span>Sonraki tarama: {dateFormatter.format(new Date(source.nextFetchAt))}</span><span>{source.pendingCandidateCount} bekleyen aday</span></div>
                    {source.lastError && <p className="mt-2 rounded-lg bg-[#fff4e8] px-3 py-2 text-[10px] font-semibold leading-4 text-[#8a5d32]">{source.lastError}</p>}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#7b879c]"><Activity className="size-3.5" />{source.consecutiveFailures} ardışık hata</span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
