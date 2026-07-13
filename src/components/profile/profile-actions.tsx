"use client";

import { FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Pencil, Save } from "lucide-react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import type { Viewer } from "@/lib/mock-data";

interface ProfileActionsProps {
  linkedInReady: boolean;
  viewer: Viewer;
}

export function ProfileActions({ linkedInReady, viewer }: ProfileActionsProps) {
  const [pending, startTransition] = useTransition();
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    headline: viewer.headline,
    department: viewer.department,
    portfolioUrl: viewer.portfolioUrl,
    bio: viewer.bio,
    skills: viewer.skills.join(", "),
  });
  const router = useRouter();

  const leave = () => {
    startTransition(() => {
      if (linkedInReady) {
        void signOut({ redirectTo: "/" });
      } else {
        router.push("/");
      }
    });
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: form.headline,
          department: form.department,
          portfolioUrl: form.portfolioUrl,
          bio: form.bio,
          skills: form.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Profil kaydedilemedi.");
      setOpen(false);
      router.refresh();
      toast.success("Profil bilgilerin kaydedildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Profil kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button variant="outline" className="rounded-xl bg-white text-xs font-extrabold" />}>
          <Pencil className="size-4" />Profili düzenle
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-[24px] sm:max-w-[540px]">
          <form onSubmit={saveProfile}>
            <DialogHeader>
              <DialogTitle className="font-heading text-xl">Profilini düzenle</DialogTitle>
              <DialogDescription>Kampüsteki öğrenci kartında görünen bilgileri güncelle.</DialogDescription>
            </DialogHeader>
            <div className="mt-5 grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="profile-headline">Kısa tanıtım</Label>
                <Input id="profile-headline" required value={form.headline} onChange={(event) => setForm((current) => ({ ...current, headline: event.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-department">Bölüm</Label>
                <Input id="profile-department" required value={form.department} onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-portfolio">Portfolyo bağlantısı</Label>
                <Input id="profile-portfolio" type="url" value={form.portfolioUrl} onChange={(event) => setForm((current) => ({ ...current, portfolioUrl: event.target.value }))} placeholder="https://" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-about">Hakkımda</Label>
                <Textarea id="profile-about" required minLength={10} value={form.bio} onChange={(event) => setForm((current) => ({ ...current, bio: event.target.value }))} className="min-h-28 resize-none" />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-skills">Beceriler</Label>
                <Input id="profile-skills" value={form.skills} onChange={(event) => setForm((current) => ({ ...current, skills: event.target.value }))} placeholder="Next.js, TypeScript, UI/UX" />
                <p className="text-[10px] font-semibold text-muted-foreground">Becerileri virgülle ayırabilirsin.</p>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Vazgeç</Button>
              <Button type="submit" disabled={saving} className="font-extrabold"><Save className="size-4" />{saving ? "Kaydediliyor…" : "Değişiklikleri kaydet"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Button variant="ghost" onClick={leave} disabled={pending} className="rounded-xl text-xs font-extrabold text-[#c34c40] hover:bg-[#ffe9e5] hover:text-[#c34c40]"><LogOut className="size-4" />{pending ? "Çıkılıyor…" : "Çıkış yap"}</Button>
    </div>
  );
}
