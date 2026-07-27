"use client";

import { useState } from "react";
import { LoaderCircle, RotateCcw, UserRoundX } from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SuspendedCampusUser } from "@/lib/moderation-types";

export function SuspendedUsers({ initialUsers }: { initialUsers: SuspendedCampusUser[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [selected, setSelected] = useState<SuspendedCampusUser | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const restore = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/moderation/users/${encodeURIComponent(selected.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "RESTORE", notes }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Hesap yeniden açılamadı.");
      setUsers((current) => current.filter((user) => user.id !== selected.id));
      setSelected(null);
      setNotes("");
      toast.success("Hesap erişimi yeniden açıldı");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Hesap yeniden açılamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-8 rounded-[24px] border border-[#dfe5ef] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ffe9e5] text-[#a34d45]"><UserRoundX className="size-5" /></span>
        <div>
          <h2 className="font-heading text-lg font-bold text-[#13213c]">Kısıtlı hesaplar</h2>
          <p className="mt-1 text-xs font-medium leading-5 text-[#7b879c]">Aktif kısıtlamaları incele ve gerekçe ortadan kalktıysa hesabı yeniden aç.</p>
        </div>
      </div>
      {users.length === 0 ? (
        <p className="mt-4 rounded-xl bg-[#f8f9fc] px-4 py-3 text-xs font-semibold text-[#7b879c]">Bu yönetim kapsamında kısıtlı hesap yok.</p>
      ) : (
        <div className="mt-4 divide-y divide-[#e5eaf2]">
          {users.map((user) => (
            <div key={user.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><p className="text-sm font-extrabold text-[#273550]">{user.name}</p><span className="rounded-full bg-[#f1f4f8] px-2 py-0.5 font-mono text-[10px] text-[#63708a]">{user.systemRole}</span><span className="rounded-full bg-[#e8efff] px-2 py-0.5 text-[10px] font-bold text-[#2457d6]">{user.universityName}</span></div>
                <p className="mt-1 text-xs text-[#7b879c]">{user.email} · {new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date(user.suspendedAt))}</p>
                <p className="mt-2 text-xs font-semibold leading-5 text-[#705b59]">{user.reason}</p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={() => { setSelected(user); setNotes(""); }} className="rounded-lg font-extrabold"><RotateCcw className="size-4" />Yeniden aç</Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="rounded-[24px] sm:max-w-[500px]">
          <DialogHeader><DialogTitle className="font-heading text-xl">Hesap erişimini yeniden aç</DialogTitle><DialogDescription>{selected?.name} yeniden giriş yaptığında kampüs özelliklerini kullanabilir. Önceki kaldırılmış içerikler otomatik olarak geri yayınlanmaz.</DialogDescription></DialogHeader>
          <div className="mt-5 grid gap-2"><Label htmlFor="restore-note">Karar notu <span className="font-normal text-muted-foreground">(isteğe bağlı)</span></Label><Textarea id="restore-note" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={1000} className="min-h-24 resize-none" placeholder="Hesabın neden yeniden açıldığını kaydet." /></div>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setSelected(null)}>Vazgeç</Button><Button type="button" disabled={saving} onClick={() => void restore()}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <RotateCcw className="size-4" />}{saving ? "Açılıyor…" : "Erişimi yeniden aç"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

