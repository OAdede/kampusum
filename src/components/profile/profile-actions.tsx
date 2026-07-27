"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, LoaderCircle, Pencil, Save, Trash2 } from "lucide-react";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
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
  viewer: Viewer;
}

export function ProfileActions({ viewer }: ProfileActionsProps) {
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [form, setForm] = useState({
    headline: viewer.headline,
    faculty: viewer.faculty,
    department: viewer.department,
    graduationYear: viewer.graduationYear?.toString() || "",
    campusRole: viewer.campusRole,
    portfolioUrl: viewer.portfolioUrl,
    bio: viewer.bio,
    skills: viewer.skills.join(", "),
  });
  const router = useRouter();
  const isAdminPreview = useAdminPreview();

  if (isAdminPreview) {
    return <div className="rounded-xl border border-[#cfd9ec] bg-[#f6f8fc] px-4 py-3 text-xs font-bold text-[#536078]">Bu örnek profil yalnızca öğrenci deneyimini göstermek içindir. Profil düzenleme, veri indirme, hesap silme ve çıkış işlemleri kapalıdır.</div>;
  }

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: form.headline,
          faculty: form.faculty,
          department: form.department,
          graduationYear: form.graduationYear ? Number(form.graduationYear) : null,
          campusRole: form.campusRole,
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

  const exportData = async () => {
    setExporting(true);
    try {
      const response = await fetch("/api/profile/export");
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload.error || "Verilerin hazırlanamadı.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `kampusum-verilerim-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success("Verilerinin bir kopyası indirildi");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verilerin hazırlanamadı.");
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    if (deleteConfirmation !== "SİL") return;
    setDeleting(true);
    try {
      const response = await fetch("/api/profile", { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Hesap silinemedi.");
      await signOut({ redirectTo: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Hesap silinemedi.");
      setDeleting(false);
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
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="profile-faculty">Fakülte</Label>
                  <Input id="profile-faculty" value={form.faculty} onChange={(event) => setForm((current) => ({ ...current, faculty: event.target.value }))} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="profile-year">Mezuniyet yılı</Label>
                  <Input id="profile-year" type="number" min={1950} max={2100} value={form.graduationYear} onChange={(event) => setForm((current) => ({ ...current, graduationYear: event.target.value }))} />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="profile-role">Kampüsteki durumun</Label>
                <select id="profile-role" value={form.campusRole} onChange={(event) => setForm((current) => ({ ...current, campusRole: event.target.value as Viewer["campusRole"] }))} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm outline-none focus:ring-2 focus:ring-ring/50"><option value="STUDENT">Öğrenci (beyan)</option><option value="GRADUATE">Mezun (beyan)</option><option value="STAFF">Akademik / idari personel (beyan)</option></select>
                <p className="text-xs font-semibold leading-5 text-muted-foreground">Bu seçim LinkedIn tarafından doğrulanmaz. Doğrulama eklenene kadar profilinde beyan olarak gösterilir.</p>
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

      {viewer.linkedInConnected && <Button variant="outline" onClick={() => void exportData()} disabled={exporting} className="rounded-xl bg-white text-xs font-extrabold">{exporting ? <LoaderCircle className="size-4 animate-spin" /> : <Download className="size-4" />}Verilerimi indir</Button>}

      {viewer.linkedInConnected && <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogTrigger render={<Button variant="ghost" className="rounded-xl text-xs font-extrabold text-[#a34d45] hover:bg-[#ffe9e5] hover:text-[#a34d45]" />}><Trash2 className="size-4" />Hesabı sil</DialogTrigger>
        <DialogContent className="rounded-[24px] sm:max-w-[480px]">
          <DialogHeader><DialogTitle className="font-heading text-xl text-[#8f3932]">Hesabını kalıcı olarak sil</DialogTitle><DialogDescription>Profilin, paylaşımların, kaynakların, programın ve yüklediğin dosyalar silinir. Bu işlem geri alınamaz.</DialogDescription></DialogHeader>
          <div className="mt-5 grid gap-2"><Label htmlFor="delete-confirmation">Onaylamak için <strong>SİL</strong> yaz</Label><Input id="delete-confirmation" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} autoComplete="off" /></div>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={deleteConfirmation !== "SİL" || deleting} onClick={() => void deleteAccount()}>{deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}{deleting ? "Siliniyor…" : "Hesabı ve verileri sil"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>}

      {/* Shared control so every entry point ends the real Auth.js session
          instead of only navigating away (the LinkedIn-less demo-student session
          used to survive the old router.push fallback). */}
      <SignOutButton className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-extrabold text-[#c34c40] transition-colors hover:bg-[#ffe9e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2457d6] disabled:opacity-60" />
    </div>
  );
}
