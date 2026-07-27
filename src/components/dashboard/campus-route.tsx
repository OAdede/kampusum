"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, LoaderCircle, MapPin, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { localDateTimeToIso } from "@/lib/local-date-time";
import type { ScheduleEntry } from "@/lib/mock-data";
import { useConsumedOpenFlag } from "@/hooks/use-consumed-open-flag";

const accentClasses = {
  blue: "bg-[#2457d6]",
  mint: "bg-[#62b48d]",
  saffron: "bg-[#f5b942]",
  coral: "bg-[#f26b5b]",
};

interface CampusRouteProps {
  entries: ScheduleEntry[];
  initialAddOpen?: boolean;
}

export function CampusRoute({ entries, initialAddOpen = false }: CampusRouteProps) {
  const router = useRouter();
  const isAdminPreview = useAdminPreview();
  const [programOpen, setProgramOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(initialAddOpen && !isAdminPreview);
  useConsumedOpenFlag("yeni", initialAddOpen);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Entries arrive already ordered by start time, so the first "Sırada" stop —
  // or simply the first upcoming one — is the next stop on the route.
  const nextEntry = entries.find((entry) => entry.current) ?? entries[0];

  const addScheduleItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isAdminPreview) return;
    const form = new FormData(event.currentTarget);
    const startsAt = localDateTimeToIso(String(form.get("startDate") || ""), String(form.get("startTime") || ""));
    const endsAt = localDateTimeToIso(String(form.get("endDate") || ""), String(form.get("endTime") || ""));
    if (!startsAt || !endsAt) {
      toast.error("Başlangıç ve bitiş için tarih ile saati birlikte seç.");
      return;
    }
    if (new Date(endsAt) <= new Date(startsAt)) {
      toast.error("Bitiş zamanı başlangıçtan sonra olmalı.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          code: form.get("code"),
          location: form.get("location"),
          startsAt,
          endsAt,
          kind: form.get("kind"),
          accent: form.get("accent"),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Program kaydı eklenemedi.");
      setAddOpen(false);
      toast.success("Programına yeni bir durak eklendi");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Program kaydı eklenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const deleteScheduleItem = async (id: string) => {
    if (isAdminPreview) return;
    setDeletingId(id);
    try {
      const response = await fetch(`/api/schedule/${encodeURIComponent(id)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Program kaydı silinemedi.");
      toast.success("Program kaydı kaldırıldı");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Program kaydı silinemedi.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <section className="rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.05)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-[#7b879c]">Günün rotası</p>
          <h2 className="mt-1.5 font-heading text-lg font-bold tracking-[-0.035em] text-[#13213c]">{entries.length} durağın var</h2>
        </div>
        {nextEntry && (
          <span
            className="shrink-0 rounded-xl bg-[#edf3ff] px-2.5 py-2 font-mono text-[10px] font-bold text-[#2457d6]"
            title={`Sıradaki durak: ${nextEntry.title}`}
          >
            {nextEntry.time}
          </span>
        )}
      </div>

      <div className="relative mt-5">
        <div className="absolute bottom-5 left-[6px] top-3 w-px bg-[#dfe5ef]" />
        {entries.map((entry) => (
          <div key={entry.id} className="relative grid grid-cols-[14px_48px_1fr] gap-2.5 pb-5 last:pb-0">
            <span className={`relative z-10 mt-1 size-[13px] rounded-full border-[3px] border-white ${accentClasses[entry.accent]} ring-1 ring-[#dfe5ef]`} />
            <span className="pt-0.5 font-mono text-[10px] font-semibold text-[#7b879c]">{entry.time}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-[12px] font-extrabold text-[#273550]">{entry.title}</p>
                {entry.current && <Badge className="h-4 rounded px-1.5 text-[8px]">Sırada</Badge>}
              </div>
              <p className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-[#8993a6]"><MapPin className="size-3" />{entry.location}{entry.code ? ` · ${entry.code}` : ""}</p>
            </div>
          </div>
        ))}
        {entries.length === 0 && <p className="rounded-xl border border-dashed border-[#cfd7e4] px-4 py-7 text-center text-xs font-bold text-[#7b879c]">Programında yaklaşan bir durak yok.</p>}
      </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" disabled={isAdminPreview} title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} onClick={() => setAddOpen(true)} className="h-auto rounded-xl px-3 py-3 text-[10px] font-extrabold"><Plus className="size-4 text-[#2457d6]" />{isAdminPreview ? "Salt okunur" : "Durak ekle"}</Button>
          <Button type="button" variant="ghost" onClick={() => setProgramOpen(true)} className="h-auto justify-between rounded-xl bg-[#f1f4f8] px-3 py-3 text-[10px] font-extrabold text-[#33405a] hover:bg-[#e8edf5]">Programı aç<ArrowUpRight className="size-4 text-[#2457d6]" /></Button>
        </div>
      </section>

      <Dialog open={programOpen} onOpenChange={setProgramOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Yaklaşan programın</DialogTitle>
            <DialogDescription>Derslerin, etkinliklerin ve teslimlerin tek zaman çizelgesinde.</DialogDescription>
          </DialogHeader>
          <div className="mt-3 grid gap-2">
            {entries.map((entry) => (
              <div key={entry.id} className="grid grid-cols-[54px_1fr_auto] gap-3 rounded-xl border border-[#e5eaf2] bg-[#f8f9fc] p-3">
                <span className="font-mono text-[11px] font-bold text-[#2457d6]">{entry.time}</span>
                <div>
                  <p className="text-xs font-extrabold text-[#273550]">{entry.title}</p>
                  <p className="mt-1 text-[10px] font-semibold text-[#7b879c]">{entry.endTime} · {entry.location}{entry.code ? ` · ${entry.code}` : ""}</p>
                </div>
                {!isAdminPreview && <Button type="button" variant="ghost" size="icon-sm" disabled={deletingId === entry.id} onClick={() => void deleteScheduleItem(entry.id)} className="size-7 rounded-lg text-[#a34d45] hover:bg-[#ffe9e5] hover:text-[#a34d45]">{deletingId === entry.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}<span className="sr-only">Program kaydını sil</span></Button>}
              </div>
            ))}
            {entries.length === 0 && <p className="rounded-xl border border-dashed border-[#cfd7e4] px-4 py-7 text-center text-xs font-bold text-[#7b879c]">Programın şu an boş.</p>}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!isAdminPreview && addOpen} onOpenChange={(nextOpen) => !isAdminPreview && setAddOpen(nextOpen)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[520px]">
          <form onSubmit={addScheduleItem}>
            <DialogHeader><DialogTitle className="font-heading text-xl">Programına durak ekle</DialogTitle><DialogDescription>Ders, laboratuvar, etkinlik veya teslim tarihini kaydet.</DialogDescription></DialogHeader>
            <div className="mt-5 grid gap-4">
              <div className="grid gap-2"><Label htmlFor="schedule-title">Başlık</Label><Input id="schedule-title" name="title" required minLength={2} maxLength={100} placeholder="Örn. Veri Yapıları" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor="schedule-code">Ders kodu <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="schedule-code" name="code" maxLength={24} placeholder="BIL-204" /></div><div className="grid gap-2"><Label htmlFor="schedule-kind">Tür</Label><select id="schedule-kind" name="kind" defaultValue="CLASS" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="CLASS">Ders</option><option value="LAB">Laboratuvar</option><option value="EVENT">Etkinlik</option><option value="DEADLINE">Teslim</option></select></div></div>
              <div className="grid gap-2"><Label htmlFor="schedule-location">Konum</Label><Input id="schedule-location" name="location" required maxLength={120} placeholder="Bina, salon veya çevrim içi adres" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor="schedule-start-date">Başlangıç tarihi</Label><Input id="schedule-start-date" name="startDate" type="date" required /></div><div className="grid gap-2"><Label htmlFor="schedule-start-time">Başlangıç saati</Label><Input id="schedule-start-time" name="startTime" type="time" defaultValue="09:00" required /></div><div className="grid gap-2"><Label htmlFor="schedule-end-date">Bitiş tarihi</Label><Input id="schedule-end-date" name="endDate" type="date" required /></div><div className="grid gap-2"><Label htmlFor="schedule-end-time">Bitiş saati</Label><Input id="schedule-end-time" name="endTime" type="time" defaultValue="10:00" required /></div></div>
              <div className="grid gap-2"><Label htmlFor="schedule-accent">Renk</Label><select id="schedule-accent" name="accent" defaultValue="blue" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="blue">Mavi</option><option value="mint">Nane</option><option value="saffron">Safran</option><option value="coral">Mercan</option></select></div>
            </div>
            <div className="mt-6 flex justify-end gap-2"><Button type="button" variant="ghost" onClick={() => setAddOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving} className="font-extrabold">{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Ekleniyor…" : "Programa ekle"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
