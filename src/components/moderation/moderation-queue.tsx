"use client";

import { useState } from "react";
import { EyeOff, LoaderCircle, RotateCcw, ShieldAlert, ShieldCheck, Trash2, XCircle } from "lucide-react";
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
import type { ModerationQueueItem } from "@/lib/moderation-types";

const reasonLabels: Record<ModerationQueueItem["reason"], string> = {
  SPAM: "Spam",
  HARASSMENT: "Taciz / zorbalık",
  PRIVACY: "Gizlilik",
  COPYRIGHT: "Telif hakkı",
  MISLEADING: "Yanıltıcı bilgi",
  OTHER: "Diğer",
};

type ModerationAction = "DISMISS" | "HIDE" | "REMOVE" | "RESTORE" | "SUSPEND";

const actionCopy: Record<ModerationAction, { title: string; description: string; button: string }> = {
  DISMISS: { title: "Bildirimi reddet", description: "İçerik yayında kalır ve bildirim sonuçlandırılır.", button: "İhlal yok" },
  HIDE: { title: "İçeriği gizle", description: "İçerik inceleme veya düzeltme süresince kullanıcıların akışından kaldırılır.", button: "Geçici olarak gizle" },
  REMOVE: { title: "İçeriği kaldır", description: "İçerik yayından kaldırılır. İşlem denetim kaydına yazılır.", button: "İçeriği kaldır" },
  RESTORE: { title: "İçeriği geri yükle", description: "Gizlenmiş veya kaldırılmış içerik yeniden yayınlanır.", button: "Geri yükle" },
  SUSPEND: { title: "Hesabı ve içeriği kısıtla", description: "İçerik kaldırılır ve içerik sahibinin kampüs erişimi kapatılır. Bu ağır işlemin gerekçesi kullanıcıya gösterilir ve denetim kaydına yazılır.", button: "Hesabı kısıtla" },
};

export function ModerationQueue({ initialItems }: { initialItems: ModerationQueueItem[] }) {
  const [items, setItems] = useState(initialItems);
  const [selected, setSelected] = useState<ModerationQueueItem | null>(null);
  const [action, setAction] = useState<ModerationAction>("DISMISS");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  // "Geçici olarak gizle" promises a reversible decision, and the API accepts
  // RESTORE on an already-resolved report. Keep the decisions taken in this
  // session on screen so the moderator can undo a hide/remove without leaving
  // the queue; reloading the page clears them because the report is resolved.
  const [recentDecisions, setRecentDecisions] = useState<
    Array<{ item: ModerationQueueItem; action: ModerationAction }>
  >([]);

  const openAction = (item: ModerationQueueItem, nextAction: ModerationAction) => {
    setSelected(item);
    setAction(nextAction);
    setNotes("");
  };

  const applyAction = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch("/api/moderation/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reportId: selected.id, action, notes }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Moderasyon işlemi tamamlanamadı.");
      setItems((current) => current.filter((item) => item.id !== selected.id));
      setRecentDecisions((current) => {
        const withoutSelected = current.filter((entry) => entry.item.id !== selected.id);
        return action === "RESTORE" || action === "DISMISS" || selected.subjectType === "USER"
          ? withoutSelected
          : [{ item: selected, action }, ...withoutSelected].slice(0, 5);
      });
      setSelected(null);
      toast.success(action === "RESTORE" ? "İçerik yeniden yayınlandı" : "Moderasyon kararı kaydedildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Moderasyon işlemi tamamlanamadı.");
    } finally {
      setSaving(false);
    }
  };

  const restoreDialog = (
    <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="rounded-[24px] sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">{actionCopy[action].title}</DialogTitle>
            <DialogDescription>{actionCopy[action].description}</DialogDescription>
          </DialogHeader>
          <div className="mt-5 grid gap-2">
            <Label htmlFor="moderation-notes">Karar notu {action !== "SUSPEND" && <span className="font-normal text-muted-foreground">(isteğe bağlı)</span>}</Label>
            <Textarea id="moderation-notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} className="min-h-28 resize-none" placeholder="Kararın gerekçesini kısa ve tarafsız biçimde yaz." />
            {action === "SUSPEND" && <p className="text-xs font-semibold text-[#a34d45]">En az 10 karakterlik açık ve tarafsız bir gerekçe zorunludur.</p>}
          </div>
          <DialogFooter className="mt-6">
            <Button type="button" variant="ghost" onClick={() => setSelected(null)}>Vazgeç</Button>
            <Button type="button" variant={action === "REMOVE" || action === "SUSPEND" ? "destructive" : "default"} disabled={saving || (action === "SUSPEND" && notes.trim().length < 10)} onClick={() => void applyAction()}>
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : action === "RESTORE" ? <RotateCcw className="size-4" /> : <ShieldCheck className="size-4" />}
              {saving ? "Kaydediliyor…" : actionCopy[action].button}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  );

  const undoPanel = recentDecisions.length > 0 && (
    <section className="mb-4 rounded-[24px] border border-[#e0d7ad] bg-[#fffaeb] p-4" aria-label="Bu oturumdaki kararlar">
      <p className="font-mono text-[9px] font-bold uppercase tracking-[0.17em] text-[#7a6413]">Bu oturumda verilen kararlar</p>
      <ul className="mt-3 grid gap-2">
        {recentDecisions.map((entry) => (
          <li key={entry.item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2">
            <span className="min-w-0 text-xs font-semibold text-[#4c3908]">
              <span className="font-bold">{entry.action === "HIDE" ? "Gizlendi" : "Kaldırıldı"}:</span>{" "}
              <span className="break-words">{entry.item.subjectLabel}</span>
            </span>
            <Button variant="outline" size="sm" className="h-8" onClick={() => openAction(entry.item, "RESTORE")}>
              <RotateCcw className="size-4" />
              Geri yükle
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );

  if (items.length === 0) {
    return (
      <>
        {undoPanel}
        <section className="rounded-[24px] border border-dashed border-[#cfd7e4] bg-white/70 px-6 py-16 text-center">
          <ShieldCheck className="mx-auto size-9 text-[#2d8a62]" />
          <h2 className="mt-3 font-heading text-lg font-bold text-[#33405a]">İncelenecek bildirim yok</h2>
          <p className="mx-auto mt-2 max-w-md text-xs font-medium leading-5 text-[#7b879c]">Açık kullanıcı bildirimleri burada görünür. Sonuçlandırılan her işlem denetim kaydında korunur.</p>
        </section>
        {restoreDialog}
      </>
    );
  }

  return (
    <>
      {undoPanel}
      <div className="grid gap-4">
        {items.map((item) => (
          <article key={item.id} className="rounded-[24px] border border-[#dfe5ef] bg-white p-5 shadow-[0_12px_38px_rgba(38,55,88,.045)]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{reasonLabels[item.reason]}</Badge>
                  <Badge variant="secondary">{item.universityName}</Badge>
                  <span className="font-mono text-[11px] text-[#7b879c]">{item.subjectType}</span>
                </div>
                <h2 className="mt-3 font-heading text-lg font-bold text-[#13213c]">{item.subjectLabel}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-[#536078]">{item.subjectPreview}</p>
              </div>
              <time className="font-mono text-[11px] text-[#8792a6]" dateTime={item.createdAt}>{new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(item.createdAt))}</time>
            </div>
            <div className="mt-4 rounded-2xl bg-[#f5f7fb] p-4">
              <p className="text-xs font-bold text-[#33405a]">Bildiren: {item.reporter}</p>
              <p className="mt-1 text-xs leading-5 text-[#63708a]">{item.details}</p>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => openAction(item, "DISMISS")}><XCircle className="size-4" />İhlal yok</Button>
              {item.subjectType !== "USER" && <Button variant="outline" size="sm" onClick={() => openAction(item, "HIDE")}><EyeOff className="size-4" />Gizle</Button>}
              {item.subjectType !== "USER" && <Button variant="destructive" size="sm" onClick={() => openAction(item, "REMOVE")}><Trash2 className="size-4" />Kaldır</Button>}
              {item.subjectOwnerId && (
                <Button variant="destructive" size="sm" onClick={() => openAction(item, "SUSPEND")}><ShieldAlert className="size-4" />Hesabı kısıtla</Button>
              )}
            </div>
          </article>
        ))}
      </div>

      {restoreDialog}
    </>
  );
}
