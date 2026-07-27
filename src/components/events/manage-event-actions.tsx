"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MoreHorizontal, Pencil, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { localDateTimeParts, localDateTimeToIso } from "@/lib/local-date-time";
import type { CampusEvent } from "@/lib/mock-data";

export function ManageEventActions({ event }: { event: CampusEvent }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const startParts = localDateTimeParts(event.startsAt);
  const endParts = localDateTimeParts(event.endsAt);

  const update = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    const form = new FormData(formEvent.currentTarget);
    const startsAt = localDateTimeToIso(String(form.get("startDate") || ""), String(form.get("startTime") || ""));
    const endDate = String(form.get("endDate") || "");
    const endsAt = endDate ? localDateTimeToIso(endDate, String(form.get("endTime") || "")) : null;
    const capacity = String(form.get("capacity") || "");
    if (!startsAt) {
      toast.error("Başlangıç tarihi ve saatini birlikte seç.");
      return;
    }
    if (endDate && !endsAt) {
      toast.error("Bitiş tarihi seçildiğinde bitiş saati de gerekli.");
      return;
    }
    if (endsAt && new Date(endsAt) <= new Date(startsAt)) {
      toast.error("Bitiş zamanı başlangıçtan sonra olmalı.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(event.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          description: form.get("description"),
          organizer: form.get("organizer"),
          category: event.category,
          location: form.get("location"),
          startsAt,
          endsAt,
          capacity: capacity ? Number(capacity) : null,
          coverColor: event.accent,
          tags: [],
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Etkinlik güncellenemedi.");
      setEditOpen(false);
      router.refresh();
      toast.success("Etkinlik güncellendi; katılımcılara bildirildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etkinlik güncellenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const cancel = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/events/${encodeURIComponent(event.id)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Etkinlik iptal edilemedi.");
      setCancelOpen(false);
      router.refresh();
      toast.success("Etkinlik iptal edildi; katılımcılara bildirildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etkinlik iptal edilemedi.");
    } finally {
      setSaving(false);
    }
  };

  // A cancelled event has no remaining owner action (there is no un-cancel
  // endpoint), so the trigger used to open a menu with every item greyed out.
  if (event.cancelled) {
    return (
      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#a34d45]">
        İptal edildi
      </span>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" className="size-8 rounded-lg" />}>
          <MoreHorizontal className="size-4" /><span className="sr-only">Etkinliği yönet</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-xl">
          <DropdownMenuItem onClick={() => setEditOpen(true)}><Pencil className="size-4" />Düzenle</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setCancelOpen(true)} className="text-[#a34d45]"><XCircle className="size-4" />İptal et</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[560px]">
          <form onSubmit={update}>
            <DialogHeader><DialogTitle className="font-heading text-xl">Etkinliği düzenle</DialogTitle><DialogDescription>Tarih veya konum değiştiğinde katılımcılara bildirim gönderilir.</DialogDescription></DialogHeader>
            <div className="mt-5 grid gap-4">
              <div className="grid gap-2"><Label htmlFor={`manage-event-title-${event.id}`}>Etkinlik adı</Label><Input id={`manage-event-title-${event.id}`} name="title" defaultValue={event.title} required minLength={3} maxLength={120} /></div>
              <div className="grid gap-2"><Label htmlFor={`manage-event-description-${event.id}`}>Açıklama</Label><Textarea id={`manage-event-description-${event.id}`} name="description" defaultValue={event.description} required minLength={10} maxLength={1500} className="min-h-28 resize-none" /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor={`manage-event-organizer-${event.id}`}>Düzenleyen</Label><Input id={`manage-event-organizer-${event.id}`} name="organizer" defaultValue={event.organizer} required /></div><div className="grid gap-2"><Label htmlFor={`manage-event-location-${event.id}`}>Konum</Label><Input id={`manage-event-location-${event.id}`} name="location" defaultValue={event.location} required /></div></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor={`manage-event-start-date-${event.id}`}>Başlangıç tarihi</Label><Input id={`manage-event-start-date-${event.id}`} name="startDate" type="date" defaultValue={startParts.date} required /></div><div className="grid gap-2"><Label htmlFor={`manage-event-start-time-${event.id}`}>Başlangıç saati</Label><Input id={`manage-event-start-time-${event.id}`} name="startTime" type="time" defaultValue={startParts.time} required /></div><div className="grid gap-2"><Label htmlFor={`manage-event-end-date-${event.id}`}>Bitiş tarihi <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id={`manage-event-end-date-${event.id}`} name="endDate" type="date" defaultValue={endParts.date} /></div><div className="grid gap-2"><Label htmlFor={`manage-event-end-time-${event.id}`}>Bitiş saati</Label><Input id={`manage-event-end-time-${event.id}`} name="endTime" type="time" defaultValue={endParts.time} /></div></div>
              <div className="grid gap-2"><Label htmlFor={`manage-event-capacity-${event.id}`}>Kontenjan</Label><Input id={`manage-event-capacity-${event.id}`} name="capacity" type="number" min={1} max={10000} defaultValue={event.capacity || ""} placeholder="Sınırsız" /></div>
            </div>
            <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[460px]">
          <DialogHeader><DialogTitle className="font-heading text-xl">Etkinliği iptal et</DialogTitle><DialogDescription>Etkinlik iptal olarak işaretlenir ve katılacağını belirten öğrencilere bildirim gönderilir.</DialogDescription></DialogHeader>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setCancelOpen(false)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={saving} onClick={() => void cancel()}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <XCircle className="size-4" />}{saving ? "İptal ediliyor…" : "Etkinliği iptal et"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
