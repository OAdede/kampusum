"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useConsumedOpenFlag } from "@/hooks/use-consumed-open-flag";

export function CreateCommunityDialog({ initialOpen = false }: { initialOpen?: boolean }) {
  const router = useRouter();
  const isAdminPreview = useAdminPreview();
  const [open, setOpen] = useState(initialOpen && !isAdminPreview);
  useConsumedOpenFlag("yeni", initialOpen);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const response = await fetch("/api/communities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          description: form.get("description"),
          category: form.get("category"),
          coverColor: form.get("coverColor"),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Topluluk oluşturulamadı.");
      setOpen(false);
      toast.success("Topluluk oluşturuldu; artık liderisin");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Topluluk oluşturulamadı.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !isAdminPreview && setOpen(nextOpen)}>
      <DialogTrigger render={<Button disabled={isAdminPreview} title={isAdminPreview ? "Öğrenci önizlemesi salt okunurdur" : undefined} className="rounded-xl text-xs font-extrabold" />}><Plus className="size-4" />{isAdminPreview ? "Salt okunur" : "Topluluk kur"}</DialogTrigger>
      <DialogContent className="rounded-[24px] sm:max-w-[540px]">
        <form onSubmit={submit}>
          <DialogHeader><DialogTitle className="font-heading text-xl">Yeni topluluk kur</DialogTitle><DialogDescription>Ortak bir ilgi etrafında kampüsündeki öğrencileri bir araya getir.</DialogDescription></DialogHeader>
          <div className="mt-5 grid gap-4">
            <div className="grid gap-2"><Label htmlFor="community-name">Topluluk adı</Label><Input id="community-name" name="name" required minLength={3} maxLength={100} placeholder="Örn. Oyun Geliştirme Topluluğu" /></div>
            <div className="grid gap-2"><Label htmlFor="community-category">Alan</Label><Input id="community-category" name="category" required minLength={2} maxLength={40} placeholder="Teknoloji, sanat, spor…" /></div>
            <div className="grid gap-2"><Label htmlFor="community-description">Amaç ve faaliyetler</Label><Textarea id="community-description" name="description" required minLength={10} maxLength={800} className="min-h-28 resize-none" placeholder="Kimleri bir araya getiriyorsunuz, neler yapacaksınız?" /></div>
            <div className="grid gap-2"><Label htmlFor="community-color">Topluluk rengi</Label><select id="community-color" name="coverColor" defaultValue="blue" className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="blue">Kampüs mavisi</option><option value="mint">Nane</option><option value="saffron">Safran</option><option value="coral">Mercan</option><option value="violet">Menekşe</option></select></div>
          </div>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button><Button type="submit" disabled={saving} className="font-extrabold">{saving && <LoaderCircle className="size-4 animate-spin" />}{saving ? "Kuruluyor…" : "Topluluğu kur"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
