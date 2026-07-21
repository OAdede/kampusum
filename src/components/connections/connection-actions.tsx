"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock3, LoaderCircle, MessageCircle, UserPlus, UserRoundX, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAdminPreview } from "@/components/admin-preview/admin-preview-context";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ConnectionState } from "@/lib/social-types";

interface ConnectionActionsProps {
  userId: string;
  userName: string;
  initialConnection: ConnectionState | null;
  compact?: boolean;
}

export function ConnectionActions({ userId, userName, initialConnection, compact = false }: ConnectionActionsProps) {
  const [connection, setConnection] = useState(initialConnection);
  const [saving, setSaving] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const router = useRouter();
  const isAdminPreview = useAdminPreview();

  if (isAdminPreview) {
    return <Button type="button" variant="outline" size={compact ? "sm" : "default"} disabled title="Öğrenci önizlemesinde bağlantı işlemleri kapalıdır" className="rounded-xl bg-white font-extrabold shadow-none"><UserPlus className="size-4" />Salt okunur önizleme</Button>;
  }

  const sendRequest = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/connections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const payload = (await response.json()) as { error?: string; data?: { id: string; status: "PENDING" } };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Bağlantı isteği gönderilemedi.");
      setConnection({ id: payload.data.id, status: "PENDING", direction: "OUTGOING", conversationId: null });
      toast.success(`${userName} kullanıcısına bağlantı isteği gönderildi`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bağlantı isteği gönderilemedi.");
    } finally {
      setSaving(false);
    }
  };

  const respond = async (action: "ACCEPT" | "DECLINE") => {
    if (!connection) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/connections/${encodeURIComponent(connection.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const payload = (await response.json()) as { error?: string; data?: { status: "ACCEPTED" | "DECLINED"; conversationId?: string } };
      if (!response.ok || !payload.data) throw new Error(payload.error || "Bağlantı isteği güncellenemedi.");
      setConnection(action === "ACCEPT"
        ? { ...connection, status: "ACCEPTED", conversationId: payload.data.conversationId || null }
        : null);
      toast.success(action === "ACCEPT" ? `${userName} artık bağlantın` : "Bağlantı isteği reddedildi");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bağlantı isteği güncellenemedi.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!connection) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/connections/${encodeURIComponent(connection.id)}`, { method: "DELETE" });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Bağlantı kaldırılamadı.");
      const wasAccepted = connection.status === "ACCEPTED";
      setConnection(null);
      setDisconnectOpen(false);
      toast.success(wasAccepted ? "Bağlantı kaldırıldı" : "Bağlantı isteği geri çekildi");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bağlantı kaldırılamadı.");
    } finally {
      setSaving(false);
    }
  };

  if (!connection || connection.status === "DECLINED") {
    return <Button type="button" size={compact ? "sm" : "default"} disabled={saving} onClick={() => void sendRequest()} className="rounded-xl font-extrabold"><UserPlus className="size-4" />{saving ? "Gönderiliyor…" : "Bağlantı kur"}</Button>;
  }

  if (connection.status === "PENDING" && connection.direction === "INCOMING") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button type="button" size={compact ? "sm" : "default"} disabled={saving} onClick={() => void respond("ACCEPT")} className="rounded-xl font-extrabold">{saving ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}Kabul et</Button>
        <Button type="button" variant="outline" size={compact ? "sm" : "default"} disabled={saving} onClick={() => void respond("DECLINE")} className="rounded-xl bg-white font-extrabold shadow-none"><X className="size-4" />Reddet</Button>
      </div>
    );
  }

  if (connection.status === "PENDING") {
    return (
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size={compact ? "sm" : "default"} disabled className="rounded-xl bg-white font-extrabold shadow-none"><Clock3 className="size-4" />İstek bekliyor</Button>
        <Button type="button" variant="ghost" size={compact ? "sm" : "default"} disabled={saving} onClick={() => void remove()} className="rounded-xl text-[#a34d45]"><X className="size-4" />Geri çek</Button>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {connection.conversationId && (
          <Button nativeButton={false} render={<Link href={`/mesajlar/${encodeURIComponent(connection.conversationId)}`} />} size={compact ? "sm" : "default"} className="rounded-xl font-extrabold"><MessageCircle className="size-4" />Mesaj gönder</Button>
        )}
        <Button type="button" variant="outline" size={compact ? "sm" : "default"} onClick={() => setDisconnectOpen(true)} className="rounded-xl bg-white font-extrabold text-[#63708a] shadow-none"><UserRoundX className="size-4" />Bağlantıyı kaldır</Button>
      </div>
      <Dialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <DialogContent className="rounded-[24px] sm:max-w-[460px]">
          <DialogHeader><DialogTitle className="font-heading text-xl">Bağlantıyı kaldır</DialogTitle><DialogDescription>{userName} ile bağlantın ve mesaj geçmişiniz kalıcı olarak kaldırılır.</DialogDescription></DialogHeader>
          <DialogFooter className="mt-6"><Button type="button" variant="ghost" onClick={() => setDisconnectOpen(false)}>Vazgeç</Button><Button type="button" variant="destructive" disabled={saving} onClick={() => void remove()}>{saving ? <LoaderCircle className="size-4 animate-spin" /> : <UserRoundX className="size-4" />}{saving ? "Kaldırılıyor…" : "Bağlantıyı kaldır"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
