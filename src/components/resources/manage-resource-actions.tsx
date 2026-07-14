"use client";

import { FormEvent, useState } from "react";
import { LoaderCircle, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ResourceItem } from "@/lib/mock-data";

const categoryOptions = [
  ["NOTE", "Ders notu"],
  ["SLIDE", "Sunum"],
  ["EXAM", "Çıkmış soru"],
  ["LINK", "Bağlantı"],
] as const;

export function ManageResourceActions({
  resource,
  onUpdated,
  onDeleted,
}: {
  resource: ResourceItem;
  onUpdated: (resource: ResourceItem) => void;
  onDeleted: (resourceId: string) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const update = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category")) as ResourceItem["rawCategory"];
    const categoryLabel = categoryOptions.find(([value]) => value === category)?.[1] || "Bağlantı";
    const tags = String(form.get("tags") || "").split(/[,\s]+/).map((tag) => tag.replace(/^#/, "").trim()).filter(Boolean).slice(0, 6);
    setSaving(true);
    try {
      const response = await fetch(`/api/resources/${encodeURIComponent(resource.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          description: form.get("description"),
          courseCode: form.get("courseCode"),
          category,
          url: form.get("url"),
          tags,
          rightsConfirmed: form.get("rightsConfirmed") === "on",
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Kaynak güncellenemedi.");
      onUpdated({
        ...resource,
        title: String(form.get("title")),
        description: String(form.get("description")),
        courseCode: String(form.get("courseCode") || "GENEL").toLocaleUpperCase("tr-TR"),
        category: categoryLabel,
        rawCategory: category,
        tags,
        url: String(form.get("url") || "") || resource.url,
      });
      setEditOpen(false);
      toast.success("Kaynak bilgileri güncellendi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kaynak güncellenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      const response = await fetch(`/api/resources/${encodeURIComponent(resource.id)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Kaynak kaldırılamadı.");
      onDeleted(resource.id);
      setDeleteOpen(false);
      toast.success("Kaynak ve bağlı dosya kaldırıldı");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kaynak kaldırılamadı.");
    } finally {
      setSaving(false);
    }
  };

  const externalUrl = resource.url?.startsWith("http") ? resource.url : "";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" className="size-8 rounded-lg" />}><MoreHorizontal className="size-4" /><span className="sr-only">Kaynağı yönet</span></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="rounded-xl"><DropdownMenuItem onClick={() => setEditOpen(true)}><Pencil className="size-4" />Düzenle</DropdownMenuItem><DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-[#a34d45]"><Trash2 className="size-4" />Kaynağı kaldır</DropdownMenuItem></DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[540px]">
          <form onSubmit={update}>
            <DialogHeader><DialogTitle className="font-heading text-xl">Kaynağı düzenle</DialogTitle><DialogDescription>Dosyayı değiştirmeden başlık, ders ve açıklama bilgilerini güncelle.</DialogDescription></DialogHeader>
            <div className="mt-5 grid gap-4">
              <div className="grid gap-2"><Label htmlFor={`resource-title-${resource.id}`}>Başlık</Label><Input id={`resource-title-${resource.id}`} name="title" defaultValue={resource.title} required minLength={3} maxLength={120} /></div>
              <div className="grid gap-4 sm:grid-cols-2"><div className="grid gap-2"><Label htmlFor={`resource-code-${resource.id}`}>Ders kodu</Label><Input id={`resource-code-${resource.id}`} name="courseCode" defaultValue={resource.courseCode === "GENEL" ? "" : resource.courseCode} /></div><div className="grid gap-2"><Label htmlFor={`resource-type-${resource.id}`}>Tür</Label><select id={`resource-type-${resource.id}`} name="category" defaultValue={resource.rawCategory || "LINK"} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50">{categoryOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></div>
              <div className="grid gap-2"><Label htmlFor={`resource-description-${resource.id}`}>Açıklama</Label><Textarea id={`resource-description-${resource.id}`} name="description" defaultValue={resource.description} maxLength={600} className="min-h-24 resize-none" /></div>
              <div className="grid gap-2"><Label htmlFor={`resource-url-${resource.id}`}>Dış bağlantı</Label><Input id={`resource-url-${resource.id}`} name="url" type="url" defaultValue={externalUrl} placeholder="https://" /></div>
              <div className="grid gap-2"><Label htmlFor={`resource-tags-${resource.id}`}>Etiketler</Label><Input id={`resource-tags-${resource.id}`} name="tags" defaultValue={resource.tags.join(", ")} /></div>
              <label className="flex items-start gap-3 rounded-xl border border-[#e3e8f0] bg-[#f8f9fc] p-3 text-[11px] font-semibold leading-5 text-[#63708a]"><input name="rightsConfirmed" type="checkbox" required className="mt-0.5 size-4 accent-[#2457d6]" /><span>Bu kaynağı paylaşma hakkımın devam ettiğini ve kişisel veri ya da korsan içerik barındırmadığını onaylıyorum.</span></label>
            </div>
            <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setEditOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving}>{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[460px]"><DialogHeader><DialogTitle className="font-heading text-xl">Kaynağı kaldır</DialogTitle><DialogDescription>Kaynak kütüphaneden kaldırılır. Kampüsüm deposundaki bağlı dosya da kalıcı olarak silinir.</DialogDescription></DialogHeader><DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={saving} onClick={() => void remove()}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{saving ? "Kaldırılıyor…" : "Kaynağı kaldır"}</Button></DialogFooter></DialogContent>
      </Dialog>
    </>
  );
}
