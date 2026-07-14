"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Community } from "@/lib/mock-data";

export function ManageCommunityActions({ community }: { community: Community }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(community.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
          category: form.get("category"),
          coverColor: community.accent,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Topluluk güncellenemedi.");
      setEditOpen(false);
      router.refresh();
      toast.success("Topluluk bilgileri güncellendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Topluluk güncellenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/communities/${encodeURIComponent(community.id)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Topluluk kaldırılamadı.");
      setDeleteOpen(false);
      router.refresh();
      toast.success("Topluluk kapatıldı; üyelere bildirildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Topluluk kaldırılamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" className="size-8 rounded-lg" />}><MoreHorizontal className="size-4" /><span className="sr-only">Topluluğu yönet</span></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-xl"><DropdownMenuItem onClick={() => setEditOpen(true)}><Pencil className="size-4" />Düzenle</DropdownMenuItem><DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-[#a34d45]"><Trash2 className="size-4" />Topluluğu kapat</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[520px]">
          <form onSubmit={update}>
            <DialogHeader><DialogTitle className="font-heading text-xl">Topluluğu düzenle</DialogTitle><DialogDescription>Adı, alanı ve açıklamayı topluluğun güncel amacına göre düzenle.</DialogDescription></DialogHeader>
            <div className="mt-5 grid gap-4"><div className="grid gap-2"><Label htmlFor={`community-name-${community.id}`}>Topluluk adı</Label><Input id={`community-name-${community.id}`} name="name" defaultValue={community.name} required minLength={3} maxLength={100} /></div><div className="grid gap-2"><Label htmlFor={`community-category-${community.id}`}>Alan</Label><Input id={`community-category-${community.id}`} name="category" defaultValue={community.category} required maxLength={40} /></div><div className="grid gap-2"><Label htmlFor={`community-description-${community.id}`}>Açıklama</Label><Textarea id={`community-description-${community.id}`} name="description" defaultValue={community.description} required minLength={10} maxLength={800} className="min-h-28 resize-none" /></div></div>
            <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[460px]"><DialogHeader><DialogTitle className="font-heading text-xl">Topluluğu kapat</DialogTitle><DialogDescription>Topluluk dizinden kaldırılır ve mevcut üyelere bildirim gönderilir. Bu işlem moderasyon kayıtlarında korunur.</DialogDescription></DialogHeader><DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={saving} onClick={() => void remove()}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{saving ? "Kapatılıyor…" : "Topluluğu kapat"}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  );
}
