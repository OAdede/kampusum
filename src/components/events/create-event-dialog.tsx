"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { localDateTimeToIso } from "@/lib/local-date-time";
import { useConsumedOpenFlag } from "@/hooks/use-consumed-open-flag";

const categories = ["Akademik", "Kariyer", "Teknoloji", "Sosyal", "Spor", "Sanat", "Gönüllülük"];

export function CreateEventDialog({ initialOpen = false }: { initialOpen?: boolean }) {
  const router = useRouter();
  const isAdminPreview = useAdminPreview();
  const [open, setOpen] = useState(initialOpen && !isAdminPreview);
  useConsumedOpenFlag("yeni", initialOpen);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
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
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          description: form.get("description"),
          organizer: form.get("organizer"),
          category: form.get("category"),
          location: form.get("location"),
          startsAt,
          endsAt,
          capacity: capacity ? Number(capacity) : null,
          coverColor: form.get("coverColor"),
          tags: [],
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Etkinlik oluşturulamadı.");
      setOpen(false);
      toast.success("Etkinlik kampüs takvimine eklendi");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Etkinlik oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isAdminPreview && setOpen(nextOpen)}>
      <DialogTrigger render={<Button disabled={isAdminPreview} title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} className="rounded-xl text-xs font-extrabold" />}><CalendarPlus className="size-4" />{isAdminPreview ? "Salt okunur" : "Etkinlik ekle"}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[580px]">
        <form onSubmit={submit}>
          <DialogHeader><DialogTitle className="font-heading text-xl">Kampüs etkinliği oluştur</DialogTitle><DialogDescription>Öğrencilerin katılabileceği gerçek bir buluşmayı kampüs takvimine ekle.</DialogDescription></DialogHeader>
          <div className="mt-5 grid gap-4">
            <div className="grid gap-2"><Label htmlFor="event-title">Etkinlik adı</Label><Input id="event-title" name="title" required minLength={3} maxLength={120} placeholder="Örn. Mezunlarla kariyer sohbeti" /></div>
            <div className="grid gap-2"><Label htmlFor="event-description">Açıklama</Label><Textarea id="event-description" name="description" required minLength={10} maxLength={1500} className="min-h-24 resize-none" placeholder="Etkinliğin içeriği, kimler için olduğu ve katılım ayrıntıları" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label htmlFor="event-organizer">Düzenleyen</Label><Input id="event-organizer" name="organizer" required maxLength={120} placeholder="Topluluk veya kişi adı" /></div>
              <div className="grid gap-2"><Label htmlFor="event-category">Kategori</Label><select id="event-category" name="category" defaultValue="Akademik" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50">{categories.map((category) => <option key={category}>{category}</option>)}</select></div>
            </div>
            <div className="grid gap-2"><Label htmlFor="event-location">Konum</Label><Input id="event-location" name="location" required maxLength={180} placeholder="Kampüs, bina ve salon" /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label htmlFor="event-start-date">Başlangıç tarihi</Label><Input id="event-start-date" name="startDate" type="date" required /></div>
              <div className="grid gap-2"><Label htmlFor="event-start-time">Başlangıç saati</Label><Input id="event-start-time" name="startTime" type="time" defaultValue="12:00" required /></div>
              <div className="grid gap-2"><Label htmlFor="event-end-date">Bitiş tarihi <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="event-end-date" name="endDate" type="date" /></div>
              <div className="grid gap-2"><Label htmlFor="event-end-time">Bitiş saati</Label><Input id="event-end-time" name="endTime" type="time" defaultValue="13:00" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2"><Label htmlFor="event-capacity">Kontenjan <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Input id="event-capacity" name="capacity" type="number" min={1} max={10000} placeholder="Sınırsız" /></div>
              <div className="grid gap-2"><Label htmlFor="event-color">Kart rengi</Label><select id="event-color" name="coverColor" defaultValue="blue" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="blue">Kampüs mavisi</option><option value="mint">Nane</option><option value="saffron">Safran</option><option value="coral">Mercan</option><option value="violet">Menekşe</option></select></div>
            </div>
          </div>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving} className="font-extrabold">{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Ekleniyor…" : "Etkinliği yayınla"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
